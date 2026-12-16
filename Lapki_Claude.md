# Little Paws — a kitten and a family task tracker

Build a small English-language app for a family. Children and parents check off daily tasks, look after their own virtual kittens and see how much they did over a month. Return one complete file named `Lapki.html` that can be downloaded and opened in a browser. If that file is attached, update it in place and keep the family’s existing data. Show an interactive preview when possible.

## Family profiles

Design the first version for a shared family computer or tablet. On the first visit, ask for a name, a role (Child or Parent), a kitten name and a coat colour. The Family menu lets someone add, edit or switch profiles. Each person has their own kitten, task list, history, wallet and wardrobe. Let family members choose their profile by name.

## Day

Show today’s local date, the kitten and a checklist with large tap targets. Offer a few age-appropriate starter tasks. Let people add a task just for today or for every day, and remove a task from their list. Each check earns one heart. Unchecking it takes that heart back. Daily tasks start unchecked each morning, and earlier checkmarks stay in the chart. Use the device’s local calendar date.

Make the kitten smile when it receives a heart and advance a level every five hearts. The Pet kitten button gives a friendly response. Petting never changes the task totals or the wallet. After a missed day, welcome the family back.

## Coins and the kitten shop

Give a profile one coin the first time all of its scheduled tasks for a local date are checked. At least one task must be due. Award the coin immediately and remember the date. Once earned, it stays earned even if someone unchecks a task, adds another task or spends the coin. Checking everything off again on the same date cannot award a second coin. Each family member earns independently. Show the balance and today’s reward status on the Day screen.

In the Shop, show the active kitten in its current outfit, the available balance, a picture of each item and its price.

| Item | Type | Price |
| --- | --- | --- |
| Cherry bow | Accessory | 1 coin |
| Mint sweater | Clothes | 2 coins |
| Star beret | Accessory | 3 coins |
| Sunny raincoat | Clothes | 4 coins |

Buying an item deducts its price once and puts it on the kitten. Keep purchased items in that kitten’s wardrobe. Let the owner take them off and put them back on for free. Support one piece of clothing and one accessory at a time. Show how many more coins an unaffordable item needs. Draw the actual outfit on the kitten in both Day and Shop. Save purchases and outfit selections after every change.

## Month

Draw a bar chart from the real checkmarks. Each column is a calendar day, and its height is the number of completed tasks. Let the family pick a month, open a day to see the finished tasks, and switch between the active profile and the whole family. Show the monthly total and the number of days with at least one completed task in that view. Account for leap years and months of different lengths. Make future days visually distinct from past days with zero tasks. Removing a task from the current list must preserve its history.

## Interface and saving

Use short English labels and English dates, warm colours, readable type, generous buttons and a friendly pixel-art kitten. Support phones, tablets, keyboard navigation and reduced motion. Include the artwork, CSS and JavaScript in the HTML so the local edition works offline. Keep the current storage key and existing profiles, names, tasks and history. Translate the old built-in starter labels. Start awarding coins with this update. Credit an already-completed checklist for today on upgrade. The old data did not record complete historical checklists. If browser storage is unavailable, explain how long the current session will last.

## Acceptance checks

1. Give a child two checked tasks and a parent one. The personal charts show two and one, and the family chart shows three. Undo one check and confirm that the totals and hearts change together.
2. Create a profile with three tasks. Two checkmarks earn zero coins. The third earns exactly one. Undo and redo the last task, add another task, switch profiles and reload. The coin total stays at one until it is spent or another day is completed. An empty checklist earns zero.
3. Buy the Cherry bow with the first coin. The balance becomes zero and the bow appears on the kitten. Take it off, put it back on and reload. It remains owned. Another family member’s wallet and outfit remain independent.
4. Finish the next day to earn a new coin. Save for the Mint sweater, wear it with the bow, then switch accessories. Retain earlier purchases and monthly history. Check month boundaries, leap day and narrow screens.

## Optional follow-up for the same person on two devices

For a private prototype in Claude on the web or desktop, use this brief:

> Build this as a Claude Artifact with personal persistent storage. Keep all family profiles inside my private artifact data, including the task history, coins and wardrobe. Let me reopen the same artifact under my own Claude account on another device and continue where I left off.

## Optional follow-up for an independent family app

The downloadable edition stores progress in the current browser. When I ask for device sync, use this brief:

> Add an online edition of Little Paws using Firebase Hosting, email/password Authentication and Cloud Firestore. A parent creates one family login and can use it on a phone, tablet or computer. After sign-in, show the same selectable family profiles on every device. Scope reads and writes to the signed-in family's user ID using Firestore Security Rules. Listen for updates to tasks, history, coins, purchases and outfits. Use a stable family time zone, one reward record per profile and date, and transactions for rewards and purchases so two devices cannot double-award or double-spend. Add an export button to the local file so the original browser can save its progress as JSON. Let the signed-in parent import that file once without overwriting a populated family. Give me the setup steps and test the same profile on two devices.
