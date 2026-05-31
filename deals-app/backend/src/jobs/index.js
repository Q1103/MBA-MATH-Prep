const cron = require('node-cron');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function cleanupExpiredTokens() {
  const result = await prisma.qRToken.updateMany({
    where: { status: 'PENDING', expiresAt: { lt: new Date() } },
    data: { status: 'EXPIRED' }
  });
  if (result.count > 0) console.log(`Cleaned up ${result.count} expired QR tokens`);
}

async function sendWeeklyDigests() {
  const users = await prisma.user.findMany({
    where: { subscriptionStatus: 'ACTIVE', fcmToken: { not: null } }
  });

  await prisma.notification.createMany({
    data: users.map((u) => ({
      userId: u.id,
      type: 'WEEKLY_DIGEST',
      title: 'Weekend deals near you 🍽️',
      body: 'Check out this week\'s top deals — new offers just added!'
    }))
  });
  console.log(`Weekly digest sent to ${users.length} users`);
}

async function sendMonthlySummaries() {
  const users = await prisma.user.findMany({
    where: { subscriptionStatus: 'ACTIVE' },
    include: {
      redemptions: {
        where: { createdAt: { gte: new Date(new Date().setDate(1)) } },
        include: { deal: { select: { estimatedSavings: true } } }
      }
    }
  });

  for (const user of users) {
    const savings = user.redemptions.reduce((sum, r) => sum + (r.deal.estimatedSavings || 0), 0);
    if (savings > 0) {
      await prisma.notification.create({
        data: {
          userId: user.id,
          type: 'MONTHLY_SUMMARY',
          title: `Last month you saved $${savings.toFixed(0)}!`,
          body: `That's ${(savings / 9.99).toFixed(1)}x your subscription cost. Keep it up!`
        }
      });
    }
  }
  console.log(`Monthly summaries sent to ${users.length} users`);
}

async function reengageInactiveUsers() {
  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

  const inactiveUsers = await prisma.user.findMany({
    where: {
      subscriptionStatus: 'ACTIVE',
      redemptions: { none: { createdAt: { gte: fourteenDaysAgo } } }
    },
    select: { id: true, firstName: true }
  });

  await prisma.notification.createMany({
    data: inactiveUsers.map((u) => ({
      userId: u.id,
      type: 'REENGAGEMENT',
      title: 'You\'ve been missed! 👀',
      body: `Hey ${u.firstName}, you have unused deals expiring this month. Don't leave savings on the table!`
    }))
  });
  console.log(`Re-engagement sent to ${inactiveUsers.length} inactive users`);
}

function startCronJobs() {
  // Every 2 minutes — clean expired QR tokens
  cron.schedule('*/2 * * * *', cleanupExpiredTokens);

  // Every Thursday at 5pm — weekly digest
  cron.schedule('0 17 * * 4', sendWeeklyDigests);

  // 1st of every month at 9am — monthly summary
  cron.schedule('0 9 1 * *', sendMonthlySummaries);

  // Every Tuesday at noon — re-engagement
  cron.schedule('0 12 * * 2', reengageInactiveUsers);

  console.log('⏰ Cron jobs started');
}

module.exports = { startCronJobs };
