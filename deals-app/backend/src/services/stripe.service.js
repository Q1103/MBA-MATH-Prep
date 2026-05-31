const Stripe = require('stripe');
const { PrismaClient } = require('@prisma/client');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const prisma = new PrismaClient();

const PLAN_PRICES = {
  INDIVIDUAL_MONTHLY: process.env.STRIPE_INDIVIDUAL_MONTHLY_PRICE_ID,
  INDIVIDUAL_ANNUAL: process.env.STRIPE_INDIVIDUAL_ANNUAL_PRICE_ID,
  FAMILY_MONTHLY: process.env.STRIPE_FAMILY_MONTHLY_PRICE_ID,
  FAMILY_ANNUAL: process.env.STRIPE_FAMILY_ANNUAL_PRICE_ID,
  FOUNDING_MEMBER: process.env.STRIPE_FOUNDING_PRICE_ID
};

async function createCustomer(user) {
  const customer = await stripe.customers.create({
    email: user.email,
    name: `${user.firstName} ${user.lastName}`,
    metadata: { userId: user.id }
  });
  await prisma.user.update({
    where: { id: user.id },
    data: { stripeCustomerId: customer.id }
  });
  return customer;
}

async function createSubscription(userId, planType) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  let customerId = user.stripeCustomerId;

  if (!customerId) {
    const customer = await createCustomer(user);
    customerId = customer.id;
  }

  const priceId = PLAN_PRICES[planType];
  if (!priceId) throw new Error(`Invalid plan type: ${planType}`);

  const subscription = await stripe.subscriptions.create({
    customer: customerId,
    items: [{ price: priceId }],
    payment_behavior: 'default_incomplete',
    payment_settings: { save_default_payment_method: 'on_subscription' },
    expand: ['latest_invoice.payment_intent']
  });

  await prisma.user.update({
    where: { id: userId },
    data: {
      subscriptionId: subscription.id,
      subscriptionPlan: planType,
      subscriptionStatus: 'TRIALING'
    }
  });

  return {
    subscriptionId: subscription.id,
    clientSecret: subscription.latest_invoice?.payment_intent?.client_secret
  };
}

async function cancelSubscription(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user.subscriptionId) throw new Error('No active subscription');

  const subscription = await stripe.subscriptions.update(user.subscriptionId, {
    cancel_at_period_end: true
  });

  await prisma.user.update({
    where: { id: userId },
    data: { subscriptionStatus: 'CANCELLED', subscriptionEnds: new Date(subscription.cancel_at * 1000) }
  });

  return { cancelAt: new Date(subscription.cancel_at * 1000) };
}

async function getInvoices(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user.stripeCustomerId) return [];

  const invoices = await stripe.invoices.list({
    customer: user.stripeCustomerId,
    limit: 12
  });

  return invoices.data.map((inv) => ({
    id: inv.id,
    date: new Date(inv.created * 1000),
    amount: inv.amount_paid / 100,
    currency: inv.currency.toUpperCase(),
    status: inv.status,
    pdfUrl: inv.invoice_pdf
  }));
}

async function handleWebhook(rawBody, signature) {
  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    throw new Error(`Webhook signature verification failed: ${err.message}`);
  }

  // Idempotency check
  const existing = await prisma.stripeEvent.findUnique({ where: { id: event.id } });
  if (existing) return { received: true, duplicate: true };

  await prisma.stripeEvent.create({ data: { id: event.id, type: event.type } });

  const handlers = {
    'invoice.payment_succeeded': handlePaymentSucceeded,
    'invoice.payment_failed': handlePaymentFailed,
    'customer.subscription.deleted': handleSubscriptionDeleted,
    'customer.subscription.updated': handleSubscriptionUpdated
  };

  const handler = handlers[event.type];
  if (handler) await handler(event.data.object);

  return { received: true };
}

async function handlePaymentSucceeded(invoice) {
  const subscription = await stripe.subscriptions.retrieve(invoice.subscription);
  const user = await prisma.user.findFirst({ where: { stripeCustomerId: invoice.customer } });
  if (!user) return;

  await prisma.user.update({
    where: { id: user.id },
    data: {
      subscriptionStatus: 'ACTIVE',
      subscriptionEnds: new Date(subscription.current_period_end * 1000)
    }
  });
}

async function handlePaymentFailed(invoice) {
  const user = await prisma.user.findFirst({ where: { stripeCustomerId: invoice.customer } });
  if (!user) return;

  await prisma.user.update({ where: { id: user.id }, data: { subscriptionStatus: 'GRACE' } });

  await prisma.notification.create({
    data: {
      userId: user.id,
      type: 'PAYMENT_FAILED',
      title: 'Payment Failed',
      body: 'Your DEALS subscription payment failed. Update your payment method to keep your access.'
    }
  });
}

async function handleSubscriptionDeleted(subscription) {
  const user = await prisma.user.findFirst({ where: { stripeCustomerId: subscription.customer } });
  if (!user) return;
  await prisma.user.update({ where: { id: user.id }, data: { subscriptionStatus: 'INACTIVE', subscriptionId: null } });
}

async function handleSubscriptionUpdated(subscription) {
  const user = await prisma.user.findFirst({ where: { stripeCustomerId: subscription.customer } });
  if (!user) return;

  const statusMap = {
    active: 'ACTIVE',
    trialing: 'TRIALING',
    past_due: 'GRACE',
    canceled: 'CANCELLED',
    unpaid: 'SUSPENDED'
  };

  const status = statusMap[subscription.status] || 'INACTIVE';
  await prisma.user.update({
    where: { id: user.id },
    data: { subscriptionStatus: status, subscriptionEnds: new Date(subscription.current_period_end * 1000) }
  });
}

module.exports = { createCustomer, createSubscription, cancelSubscription, getInvoices, handleWebhook };
