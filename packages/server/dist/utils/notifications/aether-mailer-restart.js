import { db } from "../../db/index.js";
import { notifications } from "../../db/schema/index.js";
import AetherMailerRestartEmail from "../../emails/emails/aether-mailer-restart.js";
import { render } from "@react-email/components";
import { format } from "date-fns";
import { eq } from "drizzle-orm";
import { sendCustomNotification, sendDiscordNotification, sendEmailNotification, sendGotifyNotification, sendLarkNotification, sendMattermostNotification, sendNtfyNotification, sendPushoverNotification, sendResendNotification, sendSlackNotification, sendTeamsNotification, sendTelegramNotification, } from "./utils.js";
export const sendAetherMailerRestartNotifications = async () => {
    try {
        const date = new Date();
        const unixDate = ~~(Number(date) / 1000);
        const notificationList = await db.query.notifications.findMany({
            where: eq(notifications.aether-mailerRestart, true),
            with: {
                email: true,
                discord: true,
                telegram: true,
                slack: true,
                resend: true,
                gotify: true,
                ntfy: true,
                mattermost: true,
                custom: true,
                lark: true,
                pushover: true,
                teams: true,
            },
        });
        for (const notification of notificationList) {
            const { email, resend, discord, telegram, slack, gotify, ntfy, mattermost, custom, lark, pushover, teams, } = notification;
            try {
                if (email || resend) {
                    const template = await render(AetherMailerRestartEmail({ date: date.toLocaleString() })).catch();
                    if (email) {
                        await sendEmailNotification(email, "Aether Mailer Server Restarted", template);
                    }
                    if (resend) {
                        await sendResendNotification(resend, "Aether Mailer Server Restarted", template);
                    }
                }
                if (discord) {
                    const decorate = (decoration, text) => `${discord.decoration ? decoration : ""} ${text}`.trim();
                    await sendDiscordNotification(discord, {
                        title: decorate(">", "`✅` Aether Mailer Server Restarted"),
                        color: 0x57f287,
                        fields: [
                            {
                                name: decorate("`📅`", "Date"),
                                value: `<t:${unixDate}:D>`,
                                inline: true,
                            },
                            {
                                name: decorate("`⌚`", "Time"),
                                value: `<t:${unixDate}:t>`,
                                inline: true,
                            },
                            {
                                name: decorate("`❓`", "Type"),
                                value: "Successful",
                                inline: true,
                            },
                        ],
                        timestamp: date.toISOString(),
                        footer: {
                            text: "Aether Mailer Restart Notification",
                        },
                    });
                }
                if (gotify) {
                    const decorate = (decoration, text) => `${gotify.decoration ? decoration : ""} ${text}\n`;
                    await sendGotifyNotification(gotify, decorate("✅", "Aether Mailer Server Restarted"), `${decorate("🕒", `Date: ${date.toLocaleString()}`)}`);
                }
                if (ntfy) {
                    await sendNtfyNotification(ntfy, "Aether Mailer Server Restarted", "white_check_mark", "", `🕒Date: ${date.toLocaleString()}`);
                }
                if (telegram) {
                    await sendTelegramNotification(telegram, `<b>✅ Aether Mailer Server Restarted</b>\n\n<b>Date:</b> ${format(date, "PP")}\n<b>Time:</b> ${format(date, "pp")}`);
                }
                if (slack) {
                    const { channel } = slack;
                    await sendSlackNotification(slack, {
                        channel: channel,
                        attachments: [
                            {
                                color: "#00FF00",
                                pretext: ":white_check_mark: *Aether Mailer Server Restarted*",
                                fields: [
                                    {
                                        title: "Time",
                                        value: date.toLocaleString(),
                                        short: true,
                                    },
                                ],
                            },
                        ],
                    });
                }
                if (mattermost) {
                    await sendMattermostNotification(mattermost, {
                        text: `**✅ Aether Mailer Server Restarted**\n\n**Date:** ${format(date, "PP")}\n**Time:** ${format(date, "pp")}`,
                        channel: mattermost.channel,
                        username: mattermost.username || "Aether Mailer",
                    });
                }
                if (custom) {
                    try {
                        await sendCustomNotification(custom, {
                            title: "Aether Mailer Server Restarted",
                            message: "Aether Mailer server has been restarted successfully",
                            timestamp: date.toISOString(),
                            date: date.toLocaleString(),
                            status: "success",
                            type: "aether-mailer-restart",
                        });
                    }
                    catch (error) {
                        console.log(error);
                    }
                }
                if (lark) {
                    await sendLarkNotification(lark, {
                        msg_type: "interactive",
                        card: {
                            schema: "2.0",
                            config: {
                                update_multi: true,
                                style: {
                                    text_size: {
                                        normal_v2: {
                                            default: "normal",
                                            pc: "normal",
                                            mobile: "heading",
                                        },
                                    },
                                },
                            },
                            header: {
                                title: {
                                    tag: "plain_text",
                                    content: "✅ Aether Mailer Server Restarted",
                                },
                                subtitle: {
                                    tag: "plain_text",
                                    content: "",
                                },
                                template: "green",
                                padding: "12px 12px 12px 12px",
                            },
                            body: {
                                direction: "vertical",
                                padding: "12px 12px 12px 12px",
                                elements: [
                                    {
                                        tag: "column_set",
                                        columns: [
                                            {
                                                tag: "column",
                                                width: "weighted",
                                                elements: [
                                                    {
                                                        tag: "markdown",
                                                        content: "**Status:**\nSuccessful",
                                                        text_align: "left",
                                                        text_size: "normal_v2",
                                                    },
                                                ],
                                                vertical_align: "top",
                                                weight: 1,
                                            },
                                            {
                                                tag: "column",
                                                width: "weighted",
                                                elements: [
                                                    {
                                                        tag: "markdown",
                                                        content: `**Restart Time:**\n${format(date, "PP pp")}`,
                                                        text_align: "left",
                                                        text_size: "normal_v2",
                                                    },
                                                ],
                                                vertical_align: "top",
                                                weight: 1,
                                            },
                                        ],
                                    },
                                ],
                            },
                        },
                    });
                }
                if (pushover) {
                    await sendPushoverNotification(pushover, "Aether Mailer Server Restarted", `Date: ${date.toLocaleString()}`);
                }
                if (teams) {
                    await sendTeamsNotification(teams, {
                        title: "✅ Aether Mailer Server Restarted",
                        facts: [
                            { name: "Status", value: "Successful" },
                            { name: "Restart Time", value: format(date, "PP pp") },
                        ],
                    });
                }
            }
            catch (error) {
                console.log(error);
            }
        }
    }
    catch (error) {
        console.error("[Aether Mailer] Restart notifications failed:", error);
    }
};
