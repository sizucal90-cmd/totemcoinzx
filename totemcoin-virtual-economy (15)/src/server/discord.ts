/**
 * Server-side Discord Webhook Logger for TotemCoin DonutSMP Economy
 */

import { loadDB } from './db.js';

const DEFAULT_DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL || 'https://discord.com/api/webhooks/1536712023969370162/Q8_tYDvVv8ivgSTmk_KA2xRf5qlJdWDmtTlZxZOUdLwwC9NgvHH8URmZTE1GHYDEMCCY';

interface DiscordEmbedField {
  name: string;
  value: string;
  inline?: boolean;
}

export interface DiscordButtonComponent {
  type: number; // 2 = Button
  style: number; // 1 = Primary, 2 = Secondary, 3 = Success (Green), 4 = Danger (Red), 5 = Link
  label: string;
  custom_id?: string;
  url?: string;
  emoji?: { name: string };
  disabled?: boolean;
}

export interface DiscordActionRowComponent {
  type: number; // 1 = ActionRow
  components: DiscordButtonComponent[];
}

export async function sendDiscordLog(
  title: string,
  description: string,
  color: number = 0x8b5cf6, // Default purple
  fields: DiscordEmbedField[] = [],
  components: DiscordActionRowComponent[] = []
) {
  let webhookUrl = DEFAULT_DISCORD_WEBHOOK_URL;
  try {
    const db = loadDB();
    if (db.game_settings.discord_webhook_url) {
      webhookUrl = db.game_settings.discord_webhook_url;
    }
  } catch (e) {
    // fallback to DEFAULT_DISCORD_WEBHOOK_URL
  }

  if (!webhookUrl) return;

  try {
    const payload: any = {
      username: 'TotemCoin Economy Bot',
      avatar_url: 'https://cdn-icons-png.flaticon.com/512/1283/1283342.png',
      embeds: [
        {
          title: `🛡️ ${title}`,
          description,
          color,
          fields,
          footer: {
            text: 'TotemCoin DonutSMP Audit System • Live Server Log',
          },
          timestamp: new Date().toISOString(),
        },
      ],
    };

    if (components && components.length > 0) {
      payload.components = components;
    }

    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.error('Failed to send Discord webhook log:', err);
  }
}
