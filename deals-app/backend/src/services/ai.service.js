const OpenAI = require('openai');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function getActiveDealsContext() {
  const deals = await prisma.deal.findMany({
    where: { isActive: true, isFlagged: false, merchant: { status: 'ACTIVE' } },
    include: {
      merchant: {
        select: { businessName: true, category: true, address: true, postalCode: true, lat: true, lng: true }
      }
    },
    take: 50
  });

  return deals.map((d) => ({
    id: d.id,
    headline: d.headline,
    type: d.type,
    description: d.description,
    estimatedSavings: d.estimatedSavings,
    merchant: d.merchant.businessName,
    category: d.merchant.category,
    address: d.merchant.address,
    neighbourhood: d.merchant.postalCode,
    redemptionLimit: d.redemptionLimit,
    validDays: d.validDays
  }));
}

async function chatWithAI({ userId, message, conversationId }) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      firstName: true,
      postalCode: true,
      neighbourhoods: true,
      interests: true,
      subscriptionPlan: true,
      redemptions: {
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { deal: { select: { headline: true } }, merchant: { select: { businessName: true } } }
      }
    }
  });

  let conversation = null;
  let messages = [];

  if (conversationId) {
    conversation = await prisma.aIConversation.findFirst({
      where: { id: conversationId, userId }
    });
    if (conversation) {
      messages = conversation.messages.slice(-20);
    }
  }

  const deals = await getActiveDealsContext();
  const dealsJson = JSON.stringify(deals, null, 2);

  const systemPrompt = `You are DEALS AI, a smart, friendly local concierge for the DEALS Ottawa app — a members-only discount platform.

User: ${user.firstName} | Postal: ${user.postalCode} | Plan: ${user.subscriptionPlan}
Neighbourhoods: ${user.neighbourhoods?.join(', ') || 'Not set'}
Interests: ${user.interests?.join(', ') || 'Not set'}
Recent redemptions: ${user.redemptions.map((r) => `${r.merchant.businessName} (${r.deal.headline})`).join(', ') || 'None yet'}

ACTIVE DEALS DATABASE:
${dealsJson}

RULES:
1. Always respond with JSON: { "message": "string", "dealIds": ["id1","id2"] }
2. Recommend 1–3 specific deals by ID from the database above
3. Be warm, local, and specific — mention neighborhood names, specific savings amounts
4. If no deals match exactly, suggest the closest alternatives and explain why
5. Never recommend deals that aren't in the database
6. Keep messages under 120 words`;

  const apiMessages = [
    { role: 'system', content: systemPrompt },
    ...messages,
    { role: 'user', content: message }
  ];

  let aiResponse;
  let dealIds = [];

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: apiMessages,
      response_format: { type: 'json_object' },
      max_tokens: 400
    });

    const raw = completion.choices[0].message.content;
    const parsed = JSON.parse(raw);
    aiResponse = parsed.message || "Here are some great deals for you!";
    dealIds = parsed.dealIds || [];
  } catch (err) {
    console.error('OpenAI error, falling back:', err.message);
    aiResponse = getFallbackResponse(user, deals, message);
    dealIds = deals.slice(0, 2).map((d) => d.id);
  }

  // Persist conversation
  const newMessages = [
    ...messages,
    { role: 'user', content: message, timestamp: new Date() },
    { role: 'assistant', content: aiResponse, dealIds, timestamp: new Date() }
  ];

  if (conversation) {
    await prisma.aIConversation.update({
      where: { id: conversation.id },
      data: { messages: newMessages }
    });
  } else {
    conversation = await prisma.aIConversation.create({
      data: { userId, messages: newMessages }
    });
  }

  return { message: aiResponse, dealIds, conversationId: conversation.id };
}

function getFallbackResponse(user, deals, message) {
  const lower = message.toLowerCase();
  if (lower.includes('brunch') || lower.includes('breakfast') || lower.includes('coffee')) {
    return `Hey ${user.firstName}! For brunch and coffee, check out these great DEALS spots near you. Perfect for a relaxing morning out!`;
  }
  if (lower.includes('dinner') || lower.includes('date')) {
    return `Planning a dinner? ${user.firstName}, we've got some fantastic dining deals that'll make your evening memorable and affordable!`;
  }
  return `Hey ${user.firstName}! Here are some of our top deals right now — great value across Ottawa!`;
}

module.exports = { chatWithAI };
