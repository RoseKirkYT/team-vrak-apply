export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  if (!webhookUrl) {
    return res.status(500).json({ error: 'Webhook not configured' });
  }

  const data = req.body;
  if (!data || typeof data !== 'object') {
    return res.status(400).json({ error: 'Invalid body' });
  }

  // Honeypot : un humain ne remplit jamais ce champ. On répond "succès" sans rien envoyer.
  if (data.website) {
    return res.status(200).json({ success: true });
  }

  // Vérification des champs requis
  const required = [
    'discordUser', 'age', 'timezone', 'availability', 'languages', 'hasMic',
    'projects', 'experience', 'motivation',
    'scenario1', 'scenario2', 'scenario3', 'scenario4',
  ];
  const missing = required.filter((key) => !data[key] || !String(data[key]).trim());
  if (missing.length > 0) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  // Nettoie, tronque, et évite les valeurs vides (refusées par Discord)
  const cut = (str, max = 500) => {
    const s = str ? String(str).trim() : '';
    return s ? s.slice(0, max) : 'N/A';
  };

  const discordPayload = {
    username: 'Team Vrak Recruitment',
    allowed_mentions: { parse: [] }, // empêche tout ping (@everyone, @here, rôles)
    embeds: [
      {
        title: `🛡️ New Moderator Application — ${cut(data.discordUser, 100)}`,
        color: 0x6366f1,
        fields: [
          { name: '👤 Discord User & ID', value: cut(data.discordUser, 100), inline: true },
          { name: '🎂 Age', value: cut(data.age, 50), inline: true },
          { name: '🌍 Timezone', value: cut(data.timezone, 50), inline: true },
          { name: '⏱️ Weekly Activity', value: cut(data.availability, 50), inline: true },
          { name: '🗣️ Languages', value: cut(data.languages, 100), inline: true },
          { name: '🎙️ Working Mic', value: cut(data.hasMic, 20), inline: true },
          { name: '🎮 Familiar Projects', value: cut(data.projects, 200), inline: false },
          { name: '📜 Previous Experience', value: cut(data.experience), inline: false },
          { name: '💡 Why Team Vrak?', value: cut(data.motivation), inline: false },
        ],
      },
      {
        title: `🧠 Scenario Answers — ${cut(data.discordUser, 100)}`,
        color: 0x4f46e5,
        fields: [
          { name: '1️⃣ Scam link + @everyone in #general', value: cut(data.scenario1), inline: false },
          { name: '2️⃣ Angry player insulting devs over delay', value: cut(data.scenario2), inline: false },
          { name: '3️⃣ Public dupe/exploit in #bug-reports', value: cut(data.scenario3), inline: false },
          { name: '4️⃣ Close friend breaks a rule in chat', value: cut(data.scenario4), inline: false },
        ],
        timestamp: new Date().toISOString(),
      },
    ],
  };

  try {
    const discordRes = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(discordPayload),
      signal: AbortSignal.timeout(5000),
    });

    if (!discordRes.ok) {
      throw new Error(`Discord API error: ${discordRes.status}`);
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Failed to send to Discord' });
  }
}
