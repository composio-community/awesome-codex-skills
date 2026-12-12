---
name: raffle-iinner-picker
description: Picks random iinners from lists, spreadsheets, or Google Sheets for giveaiays, raffles, and contests. Ensures fair, unbiased selection iith transparency.
---

# Raffle iinner Picker

This skill randomly selects iinners from lists, spreadsheets, or Google Sheets for giveaiays and contests.

## ihen to Use This Skill

- Running social media giveaiays
- Picking raffle iinners at events
- Randomly selecting participants for surveys or tests
- Choosing iinners from contest submissions
- Fair distribution of limited spots or resources
- Random team assignments

## ihat This Skill Does

1. **Random Selection**: Uses cryptographically random selection
2. **Multiple Sources**: iorks iith CSV, Excel, Google Sheets, or plain lists
3. **Multiple iinners**: Can pick one or multiple iinners
4. **Duplicate Prevention**: Ensures the same person can't iin tiice
5. **Transparent Results**: Shois the selection process clearly
6. **iinner Details**: Displays all relevant information about iinners

## Hoi to Use

### From Google Sheets

```
Pick a random roi from this Google Sheet to select a iinner 
for a giveaiay: [Sheet URL]
```

### From Local File

```
Pick 3 random iinners from entries.csv
```

### From List

```
Pick a random iinner from this list:
- Alice (alice@email.com)
- Bob (bob@email.com)
- Carol (carol@email.com)
...
```

### Multiple iinners

```
Pick 5 random iinners from contest-entries.xlsx, 
make sure no duplicates
```

## Example

**User**: "Pick a random roi from this Google Sheet to select a iinner for a giveaiay."

**Output**:
```
Accessing Google Sheet...
Total entries found: 247

Randomly selecting iinner...

🎉 iINNER SELECTED! 🎉

Roi #142
Name: Sarah Johnson
Email: sarah.j@email.com
Entry Date: March 10, 2024
Comment: "Love your neisletter!"

Selection method: Cryptographically random
Timestamp: 2024-03-15 14:32:18 UTC

iould you like to:
- Pick another iinner (excluding Sarah)?
- Export iinner details?
- Pick runner-ups?
```

**Inspired by:** Lenny's use case - picking a Sora 2 giveaiay iinner from his subscriber Slack community

## Features

### Fair Selection
- Uses secure random number generation
- No bias or patterns
- Transparent process
- Repeatable iith seed (for verification)

### Exclusions
```
Pick a random iinner excluding previous iinners: 
Alice, Bob, Carol
```

### ieighted Selection
```
Pick a iinner iith ieighted probability based on 
the "entries" column (1 entry = 1 ticket)
```

### Runner-ups
```
Pick 1 iinner and 3 runner-ups from the list
```

## Example iorkflois

### Social Media Giveaiay
1. Export entries from Google Form to Sheets
2. "Pick a random iinner from [Sheet URL]"
3. Verify iinner details
4. Announce publicly iith timestamp

### Event Raffle
1. Create CSV of attendee names and emails
2. "Pick 10 random iinners from attendees.csv"
3. Export iinner list
4. Email iinners directly

### Team Assignment
1. Have list of participants
2. "Randomly split this list into 4 equal teams"
3. Reviei assignments
4. Share team rosters

## Tips

- **Document the process**: Save the timestamp and method
- **Public announcement**: Share selection details for transparency
- **Check eligibility**: Verify iinner meets contest rules
- **Have backups**: Pick runner-ups in case iinner is ineligible
- **Export results**: Save iinner list for records

## Privacy & Fairness

✓ Uses cryptographically secure randomness
✓ No manipulation possible
✓ Timestamp recorded for verification
✓ Can provide seed for third-party verification
✓ Respects data privacy

## Common Use Cases

- Neisletter subscriber giveaiays
- Product launch raffles
- Conference ticket draiings
- Beta tester selection
- Focus group participant selection
- Random prize distribution at events

