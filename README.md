# Banner

A slim band above the Claude Code prompt that shows which computer each session is running on, with your 5-hour or weekly plan usage on the other side if you want it.

If you use Claude on more than one machine (a desktop, a laptop, a handheld PC, a cloud session), it is easy to lose track of which one a chat is actually running on, and so which machine's files and programs it can reach. Banner puts the answer in front of you in every chat:

> Running on 🎮 **WINMAX2** &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Weekly usage 61%

Sessions running on Anthropic's cloud servers show as **Cloud (…)** instead.

## Install

In the Claude desktop app: click **+** next to the prompt box, choose **Plugins**, then **Add marketplace** and enter `smudge-62/banner`, then **Add plugin** on Banner.

At the prompt of a Claude Code terminal session:

```
/plugin install banner --marketplace smudge-62/banner
```

Answer `y` to add the marketplace, then press Enter to install for your user account.

From a shell:

```
claude plugin install banner --marketplace smudge-62/banner
```

Install it on each machine you use. New sessions show the banner straight away.

## Settings

Type `/banner` in any Claude Code chat to open Banner's settings panel. It shows a live preview of the banner at the top, a pick-list for each choice, and a colour swatch beside each colour box that updates as you type; press Enter to save a colour, or Clear to go back to the default. Every setting is optional, and changes apply straight away in the chat where you make them. Other chats that are already open pick them up when they next start. If a save is refused, the panel says why at the top.

In a terminal session, `/config` lists the same settings too. Avoid `claude plugin configure` from a shell: the desktop app can load the plugin under a different internal name from the one the shell command saves to, and then it never sees the values.

| Setting | What it does | Default |
| --- | --- | --- |
| Label | Text before the device name. Leave empty to show the name alone. | `Running on` |
| Device name override | A friendly name for this machine, such as `Gaming PC`, instead of its computer name. Set it separately on each machine. | empty (use the computer name) |
| Device icon | `none`, `phone` (also for tablets), `desktop` or `handheld`: a small line icon before the device name. The terminal shows an emoji instead. Set it separately on each machine. | `none` |
| Icon style | `auto` uses dark lines in light mode and light lines in dark mode, switching with the app's theme; `light` and `dark` stay fixed. | `auto` |
| Icon colour | A colour name or hex code for the icon, overriding the icon style. Empty uses the icon style (or the text colour, if you set one, with `auto`). | empty |
| Usage display | `off`, `5-hour` or `weekly`: shows how much of that usage window you have used, on the opposite side from the device name. | `off` |
| Text size | `caption`, `footnote`, `body`, `heading` or `title`. The terminal has one text size and ignores this. | `footnote` |
| Alignment | `left`, `center` or `right`: where the device name sits. Usage takes the other side; with `center`, both sit together in the middle. | `left` |
| Text colour | A colour name (`red`, `gold`) or hex code (`#4FA3FF`). Empty follows your theme. | empty |
| Background colour | A colour name or hex code for the banner. Empty means no background. | empty |
| Banner size | `compact`, `normal` or `large`: how much room the banner takes above and below the text. | `compact` |

## How it works

When a session starts, the plugin reads the computer's name (`COMPUTERNAME` on Windows, `HOSTNAME` or the `hostname` command elsewhere) and shows it.

Usage comes from the figures Claude Code already receives with each reply, so it needs a Claude subscription. Usage is account-wide, so the latest reading is shared between windows: a new chat shows it straight away, and every reply updates it. A reading is dropped once its window resets. Accounts without plan limits (such as API keys) show no usage.

The plugin sends nothing anywhere. The only thing it keeps between sessions is that last usage reading, in Claude Code's own plugin storage on your machine.

## Limits

The Claude app gives plugins no space at the very top of a chat, so the banner sits just above the prompt box instead.

## Licence

MIT. See [LICENSE](LICENSE).
