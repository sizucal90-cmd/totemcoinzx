import { Response } from 'express';
import { verifyKey, InteractionType, InteractionResponseType } from 'discord-interactions';
import { loadDB, saveDB } from './db.js';
import { createAuditLog, sendNotification } from './routes.js';
import { sendDiscordLog } from './discord.js';

export async function handleDiscordInteractions(req: any, res: Response) {
  const signature = (req.headers['x-signature-ed25519'] as string) || '';
  const timestamp = (req.headers['x-signature-timestamp'] as string) || '';

  const db = loadDB();
  const publicKey = process.env.DISCORD_PUBLIC_KEY || db.game_settings?.discord_public_key || '';

  if (publicKey && signature && timestamp) {
    const rawBody = req.rawBody || (typeof req.body === 'string' ? req.body : JSON.stringify(req.body));
    const isValid = verifyKey(rawBody, signature, timestamp, publicKey);
    if (!isValid) {
      return res.status(401).send('Invalid request signature');
    }
  }

  const interaction = req.body || {};
  const type = interaction.type;

  // Discord PING verification (Type 1)
  if (type === InteractionType.PING || type === 1) {
    return res.json({ type: InteractionResponseType.PONG || 1 });
  }

  // Discord Button Interaction (MESSAGE_COMPONENT / Type 3)
  if (type === InteractionType.MESSAGE_COMPONENT || type === 3) {
    const customId = interaction.data?.custom_id || '';
    const user = interaction.member?.user || interaction.user || {};
    const adminUsername = user.global_name || user.username || 'Discord Admin';

    // ----------------------------------------------------
    // DEPOSIT APPROVE BUTTON
    // ----------------------------------------------------
    if (customId.startsWith('dep_approve_')) {
      const depositId = customId.replace('dep_approve_', '');
      const deposit = db.deposits.find((d) => d.id === depositId);

      if (!deposit) {
        return res.json({
          type: InteractionResponseType.UPDATE_MESSAGE || 7,
          data: {
            embeds: [
              {
                title: '❌ Deposit Request Not Found',
                description: `Deposit ID \`${depositId}\` was not found in the database.`,
                color: 0xef4444,
              },
            ],
            components: [],
          },
        });
      }

      if (deposit.status !== 'PENDING') {
        return res.json({
          type: InteractionResponseType.UPDATE_MESSAGE || 7,
          data: {
            embeds: [
              {
                title: '⚠️ Request Already Processed',
                description: `Deposit request **${deposit.id}** for **${deposit.username}** was already **${deposit.status}** by ${deposit.processed_by || 'an admin'}.`,
                color: 0xf59e0b,
              },
            ],
            components: [],
          },
        });
      }

      const targetUser = db.users.find((u) => u.id === deposit.user_id);
      if (!targetUser) {
        return res.json({
          type: InteractionResponseType.UPDATE_MESSAGE || 7,
          data: {
            embeds: [
              {
                title: '❌ User Account Not Found',
                description: `The player account linked to deposit **${deposit.id}** could not be found.`,
                color: 0xef4444,
              },
            ],
            components: [],
          },
        });
      }

      // Execute Approval
      deposit.status = 'COMPLETED';
      deposit.processed_by = `@${adminUsername} (Discord Button)`;
      deposit.processed_at = new Date().toISOString();

      const balanceBefore = targetUser.tc_balance;
      targetUser.tc_balance = parseFloat((targetUser.tc_balance + deposit.tc_amount).toFixed(4));
      targetUser.total_deposited += deposit.donut_amount;

      db.transactions.unshift({
        id: `txn_dep_dc_btn_${Date.now()}`,
        user_id: targetUser.id,
        username: targetUser.username,
        type: 'DEPOSIT',
        amount_tc: deposit.tc_amount,
        amount_donut: deposit.donut_amount,
        balance_before: balanceBefore,
        balance_after: targetUser.tc_balance,
        description: `Approved via Discord Button: ${deposit.donut_amount.toLocaleString()} Donut Cash (+${deposit.tc_amount} TC)`,
        status: 'COMPLETED',
        created_at: new Date().toISOString(),
      });

      saveDB(db);

      sendNotification(targetUser.id, 'Deposit Approved', `Your deposit of ${deposit.donut_amount.toLocaleString()} Donut Cash (${deposit.tc_amount} TC) was approved directly in Discord!`, 'success');
      createAuditLog('discord_admin_btn', adminUsername, 'DISCORD_BUTTON_DEPOSIT_APPROVED', `Approved deposit ${deposit.id} for ${targetUser.username}`);

      sendDiscordLog(
        '✅ Deposit Approved via Discord Button',
        `Admin **@${adminUsername}** approved deposit **${deposit.id}** for **${targetUser.username}** (**+${deposit.tc_amount} TC**).`,
        0x22c55e
      );

      return res.json({
        type: InteractionResponseType.UPDATE_MESSAGE || 7,
        data: {
          embeds: [
            {
              title: '✅ Deposit Approved Directly in Discord',
              description: `Deposit request **${deposit.id}** for **${targetUser.username}** has been **APPROVED** and credited!`,
              color: 0x22c55e,
              fields: [
                { name: 'Player Username', value: targetUser.username, inline: true },
                { name: 'Donut Cash Received', value: deposit.donut_amount.toLocaleString(), inline: true },
                { name: 'TC Credited', value: `+${deposit.tc_amount} TC`, inline: true },
                { name: 'New Player Balance', value: `${targetUser.tc_balance} TC`, inline: true },
                { name: 'Approved By', value: `@${adminUsername}`, inline: true },
                { name: 'Timestamp', value: new Date().toLocaleString(), inline: true },
              ],
              footer: { text: 'TotemCoin DonutSMP Economy • Executed inside Discord' },
            },
          ],
          components: [], // Remove buttons
        },
      });
    }

    // ----------------------------------------------------
    // DEPOSIT REJECT BUTTON
    // ----------------------------------------------------
    if (customId.startsWith('dep_reject_')) {
      const depositId = customId.replace('dep_reject_', '');
      const deposit = db.deposits.find((d) => d.id === depositId);

      if (!deposit) {
        return res.json({
          type: InteractionResponseType.UPDATE_MESSAGE || 7,
          data: {
            embeds: [
              { title: '❌ Deposit Request Not Found', description: `Deposit ID \`${depositId}\` was not found.`, color: 0xef4444 },
            ],
            components: [],
          },
        });
      }

      if (deposit.status !== 'PENDING') {
        return res.json({
          type: InteractionResponseType.UPDATE_MESSAGE || 7,
          data: {
            embeds: [
              { title: '⚠️ Already Processed', description: `Deposit **${deposit.id}** was already **${deposit.status}**.`, color: 0xf59e0b },
            ],
            components: [],
          },
        });
      }

      deposit.status = 'REJECTED';
      deposit.processed_by = `@${adminUsername} (Discord Button)`;
      deposit.processed_at = new Date().toISOString();
      deposit.reject_reason = 'Rejected directly via Discord Button';

      saveDB(db);

      sendNotification(deposit.user_id, 'Deposit Rejected', `Your deposit request for ${deposit.donut_amount.toLocaleString()} Donut Cash was rejected via Discord.`, 'alert');
      createAuditLog('discord_admin_btn', adminUsername, 'DISCORD_BUTTON_DEPOSIT_REJECTED', `Rejected deposit ${deposit.id} for ${deposit.username}`);

      sendDiscordLog(
        '❌ Deposit Rejected via Discord Button',
        `Admin **@${adminUsername}** rejected deposit **${deposit.id}** for **${deposit.username}**.`,
        0xef4444
      );

      return res.json({
        type: InteractionResponseType.UPDATE_MESSAGE || 7,
        data: {
          embeds: [
            {
              title: '❌ Deposit Rejected Directly in Discord',
              description: `Deposit request **${deposit.id}** for **${deposit.username}** has been **REJECTED**.`,
              color: 0xef4444,
              fields: [
                { name: 'Player Username', value: deposit.username, inline: true },
                { name: 'Donut Cash Requested', value: deposit.donut_amount.toLocaleString(), inline: true },
                { name: 'Rejected By', value: `@${adminUsername}`, inline: true },
                { name: 'Timestamp', value: new Date().toLocaleString(), inline: true },
              ],
              footer: { text: 'TotemCoin DonutSMP Economy • Executed inside Discord' },
            },
          ],
          components: [],
        },
      });
    }

    // ----------------------------------------------------
    // WITHDRAWAL APPROVE BUTTON
    // ----------------------------------------------------
    if (customId.startsWith('wd_approve_')) {
      const wdId = customId.replace('wd_approve_', '');
      const wd = db.withdrawals.find((w) => w.id === wdId);

      if (!wd) {
        return res.json({
          type: InteractionResponseType.UPDATE_MESSAGE || 7,
          data: {
            embeds: [
              { title: '❌ Withdrawal Request Not Found', description: `Withdrawal ID \`${wdId}\` not found.`, color: 0xef4444 },
            ],
            components: [],
          },
        });
      }

      if (wd.status !== 'PENDING') {
        return res.json({
          type: InteractionResponseType.UPDATE_MESSAGE || 7,
          data: {
            embeds: [
              { title: '⚠️ Request Already Processed', description: `Withdrawal **${wd.id}** was already **${wd.status}**.`, color: 0xf59e0b },
            ],
            components: [],
          },
        });
      }

      const targetUser = db.users.find((u) => u.id === wd.user_id);
      if (!targetUser) {
        return res.json({
          type: InteractionResponseType.UPDATE_MESSAGE || 7,
          data: {
            embeds: [
              { title: '❌ User Account Not Found', description: `User linked to withdrawal **${wd.id}** not found.`, color: 0xef4444 },
            ],
            components: [],
          },
        });
      }

      wd.status = 'COMPLETED';
      wd.processed_by = `@${adminUsername} (Discord Button)`;
      wd.processed_at = new Date().toISOString();

      targetUser.total_withdrawn += wd.tc_amount;

      db.transactions.unshift({
        id: `txn_wd_dc_btn_${Date.now()}`,
        user_id: wd.user_id,
        username: wd.username,
        type: 'WITHDRAWAL',
        amount_tc: wd.tc_amount,
        amount_donut: wd.donut_amount,
        balance_before: targetUser.tc_balance + wd.tc_amount,
        balance_after: targetUser.tc_balance,
        description: `Approved via Discord Button: ${wd.tc_amount} TC (${wd.donut_amount.toLocaleString()} Donut Cash paid)`,
        status: 'COMPLETED',
        created_at: new Date().toISOString(),
      });

      saveDB(db);

      sendNotification(wd.user_id, 'Withdrawal Processed', `Your withdrawal of ${wd.tc_amount} TC (${wd.donut_amount.toLocaleString()} Donut Cash) was approved via Discord!`, 'success');
      createAuditLog('discord_admin_btn', adminUsername, 'DISCORD_BUTTON_WITHDRAWAL_APPROVED', `Approved withdrawal ${wd.id} for ${wd.username}`);

      sendDiscordLog(
        '✅ Withdrawal Approved via Discord Button',
        `Admin **@${adminUsername}** approved & paid withdrawal **${wd.id}** for **${wd.username}** (**${wd.tc_amount} TC**).`,
        0x22c55e
      );

      return res.json({
        type: InteractionResponseType.UPDATE_MESSAGE || 7,
        data: {
          embeds: [
            {
              title: '✅ Withdrawal Approved & Marked Paid in Discord',
              description: `Withdrawal request **${wd.id}** for **${wd.username}** (**${wd.tc_amount} TC**) has been **APPROVED** & payout recorded!`,
              color: 0x22c55e,
              fields: [
                { name: 'Player Username', value: wd.username, inline: true },
                { name: 'In-Game IGN', value: wd.donut_username, inline: true },
                { name: 'Donut Cash Paid', value: wd.donut_amount.toLocaleString(), inline: true },
                { name: 'Approved By', value: `@${adminUsername}`, inline: true },
                { name: 'Timestamp', value: new Date().toLocaleString(), inline: true },
              ],
              footer: { text: 'TotemCoin DonutSMP Economy • Executed inside Discord' },
            },
          ],
          components: [],
        },
      });
    }

    // ----------------------------------------------------
    // WITHDRAWAL REJECT BUTTON
    // ----------------------------------------------------
    if (customId.startsWith('wd_reject_')) {
      const wdId = customId.replace('wd_reject_', '');
      const wd = db.withdrawals.find((w) => w.id === wdId);

      if (!wd) {
        return res.json({
          type: InteractionResponseType.UPDATE_MESSAGE || 7,
          data: {
            embeds: [
              { title: '❌ Withdrawal Request Not Found', description: `Withdrawal ID \`${wdId}\` not found.`, color: 0xef4444 },
            ],
            components: [],
          },
        });
      }

      if (wd.status !== 'PENDING') {
        return res.json({
          type: InteractionResponseType.UPDATE_MESSAGE || 7,
          data: {
            embeds: [
              { title: '⚠️ Already Processed', description: `Withdrawal **${wd.id}** was already **${wd.status}**.`, color: 0xf59e0b },
            ],
            components: [],
          },
        });
      }

      const targetUser = db.users.find((u) => u.id === wd.user_id);
      if (targetUser) {
        targetUser.tc_balance = parseFloat((targetUser.tc_balance + wd.tc_amount).toFixed(4));
      }

      wd.status = 'REJECTED';
      wd.processed_by = `@${adminUsername} (Discord Button)`;
      wd.processed_at = new Date().toISOString();
      wd.reject_reason = 'Rejected directly via Discord Button';

      saveDB(db);

      sendNotification(wd.user_id, 'Withdrawal Rejected', `Your withdrawal of ${wd.tc_amount} TC was rejected via Discord. ${wd.tc_amount} TC refunded to your balance.`, 'warning');
      createAuditLog('discord_admin_btn', adminUsername, 'DISCORD_BUTTON_WITHDRAWAL_REJECTED', `Rejected withdrawal ${wd.id}, refunded ${wd.tc_amount} TC to ${wd.username}`);

      sendDiscordLog(
        '❌ Withdrawal Rejected via Discord Button',
        `Admin **@${adminUsername}** rejected withdrawal **${wd.id}** for **${wd.username}**. **${wd.tc_amount} TC** refunded to player.`,
        0xef4444
      );

      return res.json({
        type: InteractionResponseType.UPDATE_MESSAGE || 7,
        data: {
          embeds: [
            {
              title: '❌ Withdrawal Rejected & TC Refunded in Discord',
              description: `Withdrawal request **${wd.id}** for **${wd.username}** was rejected. **${wd.tc_amount} TC** has been refunded to player's balance!`,
              color: 0xef4444,
              fields: [
                { name: 'Player Username', value: wd.username, inline: true },
                { name: 'TC Refunded', value: `${wd.tc_amount} TC`, inline: true },
                { name: 'Rejected By', value: `@${adminUsername}`, inline: true },
                { name: 'Timestamp', value: new Date().toLocaleString(), inline: true },
              ],
              footer: { text: 'TotemCoin DonutSMP Economy • Executed inside Discord' },
            },
          ],
          components: [],
        },
      });
    }
  }

  return res.json({ type: InteractionResponseType.PONG || 1 });
}
