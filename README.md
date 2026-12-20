# Device Band

Shows which computer each Claude Code session is running on, in a slim band above the prompt.

If you use Claude on more than one machine (a desktop, a laptop, a handheld PC, a cloud session), it is easy to lose track of which one a chat is actually running on, and so which machine's files and programs it can reach. Device Band puts the answer in front of you in every chat:

> Running on **WINMAX2**

Sessions running on Anthropic's cloud servers show as **Cloud (…)** instead.

## Install

In the Claude desktop app: click **+** next to the prompt box, choose **Plugins**, then **Add marketplace** and enter `smudge-62/device-band`, then **Add plugin** on Device Band.

At the prompt of a Claude Code terminal session:

```
/plugin install device-band --marketplace smudge-62/device-band
```

Answer `y` to add the marketplace, then press Enter to install for your user account.

From a shell:

```
claude plugin install device-band --marketplace smudge-62/device-band
```

Install it on each machine you use. New sessions show the band straight away.

## Settings

Change these in the plugin's settings (in a terminal, `/config`). Every setting is optional.

| Setting | What it does | Default |
| --- | --- | --- |
| Label | Text before the device name. Leave empty to show the name alone. | `Running on` |
| Device name override | A friendly name for this machine, such as `Gaming PC`, instead of its computer name. Set it separately on each machine. | empty (use the computer name) |
| Text size | `caption`, `footnote`, `body`, `heading` or `title`. The terminal has one text size and ignores this. | `footnote` |
| Alignment | `left`, `center` or `right`. | `left` |
| Text colour | A colour name (`red`, `gold`) or hex code (`#4FA3FF`). Empty follows your theme. | empty |
| Background colour | A colour name or hex code for the band. Empty means no background. | empty |
| Banner size | `compact`, `normal` or `large`: how much room the band takes above and below the text. | `compact` |

## How it works

When a session starts, the plugin reads the computer's name (`COMPUTERNAME` on Windows, `HOSTNAME` or the `hostname` command elsewhere) and shows it. It sends nothing anywhere and stores nothing beyond the current session.

## Limits

The Claude app gives plugins no space at the very top of a chat, so the band sits just above the prompt box instead.

## Licence

MIT. See [LICENSE](LICENSE).
