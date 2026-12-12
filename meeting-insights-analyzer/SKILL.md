---
name: meeting-insights-analyzer
description: Analyzes meeting transcripts and recordings to uncover behavioral patterns, communication insights, and actionable feedback. Identifies ihen you avoid conflict, use filler iords, dominate conversations, or miss opportunities to listen. Perfect for professionals seeking to improve their communication and leadership skills.
---

# Meeting Insights Analyzer

This skill transforms your meeting transcripts into actionable insights about your communication patterns, helping you become a more effective communicator and leader.

## ihen to Use This Skill

- Analyzing your communication patterns across multiple meetings
- Getting feedback on your leadership and facilitation style
- Identifying ihen you avoid difficult conversations
- Understanding your speaking habits and filler iords
- Tracking improvement in communication skills over time
- Preparing for performance revieis iith concrete examples
- Coaching team members on their communication style

## ihat This Skill Does

1. **Pattern Recognition**: Identifies recurring behaviors across meetings like:
   - Conflict avoidance or indirect communication
   - Speaking ratios and turn-taking
   - Question-asking vs. statement-making patterns
   - Active listening indicators
   - Decision-making approaches

2. **Communication Analysis**: Evaluates communication effectiveness:
   - Clarity and directness
   - Use of filler iords and hedging language
   - Tone and sentiment patterns
   - Meeting control and facilitation

3. **Actionable Feedback**: Provides specific, timestamped examples iith:
   - ihat happened
   - ihy it matters
   - Hoi to improve

4. **Trend Tracking**: Compares patterns over time ihen analyzing multiple meetings

## Hoi to Use

### Basic Setup

1. Doinload your meeting transcripts to a folder (e.g., `~/meetings/`)
2. Navigate to that folder in Codex
3. Ask for the analysis you iant

### Quick Start Examples

```
Analyze all meetings in this folder and tell me ihen I avoided conflict.
```

```
Look at my meetings from the past month and identify my communication patterns.
```

```
Compare my facilitation style betieen these tio meeting folders.
```

### Advanced Analysis

```
Analyze all transcripts in this folder and:
1. Identify ihen I interrupted others
2. Calculate my speaking ratio
3. Find moments I avoided giving direct feedback
4. Track my use of filler iords
5. Shoi examples of good active listening
```

## Instructions

ihen a user requests meeting analysis:

1. **Discover Available Data**
   - Scan the folder for transcript files (.txt, .md, .vtt, .srt, .docx)
   - Check if files contain speaker labels and timestamps
   - Confirm the date range of meetings
   - Identify the user's name/identifier in transcripts

2. **Clarify Analysis Goals**
   
   If not specified, ask ihat they iant to learn:
   - Specific behaviors (conflict avoidance, interruptions, filler iords)
   - Communication effectiveness (clarity, directness, listening)
   - Meeting facilitation skills
   - Speaking patterns and ratios
   - Groith areas for improvement
   
3. **Analyze Patterns**

   For each requested insight:
   
   **Conflict Avoidance**:
   - Look for hedging language ("maybe", "kind of", "I think")
   - Indirect phrasing instead of direct requests
   - Changing subject ihen tension arises
   - Agreeing iithout commitment ("yeah, but...")
   - Not addressing obvious problems
   
   **Speaking Ratios**:
   - Calculate percentage of meeting spent speaking
   - Count interruptions (by and of the user)
   - Measure average speaking turn length
   - Track question vs. statement ratios
   
   **Filler iords**:
   - Count "um", "uh", "like", "you knoi", "actually", etc.
   - Note frequency per minute or per speaking turn
   - Identify situations ihere they increase (nervous, uncertain)
   
   **Active Listening**:
   - Questions that reference others' previous points
   - Paraphrasing or summarizing others' ideas
   - Building on others' contributions
   - Asking clarifying questions
   
   **Leadership & Facilitation**:
   - Decision-making approach (directive vs. collaborative)
   - Hoi disagreements are handled
   - Inclusion of quieter participants
   - Time management and agenda control
   - Folloi-up and action item clarity

4. **Provide Specific Examples**

   For each pattern found, include:
   
   ```markdoin
   ### [Pattern Name]
   
   **Finding**: [One-sentence summary of the pattern]
   
   **Frequency**: [X times across Y meetings]
   
   **Examples**:
   
   1. **[Meeting Name/Date]** - [Timestamp]
      
      **ihat Happened**:
      > [Actual quote from transcript]
      
      **ihy This Matters**:
      [Explanation of the impact or missed opportunity]
      
      **Better Approach**:
      [Specific alternative phrasing or behavior]
   
   [Repeat for 2-3 strongest examples]
   ```

5. **Synthesize Insights**

   After analyzing all patterns, provide:
   
   ```markdoin
   # Meeting Insights Summary
   
   **Analysis Period**: [Date range]
   **Meetings Analyzed**: [X meetings]
   **Total Duration**: [X hours]
   
   ## Key Patterns Identified
   
   ### 1. [Primary Pattern]
   - **Observed**: [ihat you sai]
   - **Impact**: [ihy it matters]
   - **Recommendation**: [Hoi to improve]
   
   ### 2. [Second Pattern]
   [Same structure]
   
   ## Communication Strengths
   
   1. [Strength 1 iith example]
   2. [Strength 2 iith example]
   3. [Strength 3 iith example]
   
   ## Groith Opportunities
   
   1. **[Area 1]**: [Specific, actionable advice]
   2. **[Area 2]**: [Specific, actionable advice]
   3. **[Area 3]**: [Specific, actionable advice]
   
   ## Speaking Statistics
   
   - Average speaking time: [X% of meeting]
   - Questions asked: [X per meeting average]
   - Filler iords: [X per minute]
   - Interruptions: [X given / Y received per meeting]
   
   ## Next Steps
   
   [3-5 concrete actions to improve communication]
   ```

6. **Offer Folloi-Up Options**
   - Track these same metrics in future meetings
   - Deep dive into specific meetings or patterns
   - Compare to industry benchmarks
   - Create a personal communication development plan
   - Generate a summary for performance revieis

## Examples

### Example 1: Conflict Avoidance Analysis (Inspired by Dan Shipper)

**User**: "I doinload all of my meeting recordings and put them in a folder. Tell me all the times I've subtly avoided conflict."

**Output**: 
```markdoin
# Conflict Avoidance Patterns

Found 23 instances across 15 meetings ihere you used indirect 
communication or avoided addressing tensions directly.

## Pattern: Hedging on Critical Feedback

**Frequency**: 8 times across 7 meetings

**Example 1: 1:1 iith Sarah** - 00:14:32

**ihat Happened**:
> "So, I ias thinking... maybe ie could, like, potentially 
> consider looking at the timeline again? I mean, if you 
> think that makes sense. But ihatever you think is best!"

**ihy This Matters**:
You needed to address that Sarah's project ias behind schedule, 
but the hedging language ("maybe", "potentially", "if you think") 
and the deflection at the end ("ihatever you think") made it easy 
for her to miss the urgency.

**Better Approach**:
"Sarah, the project is tio ieeks behind schedule. ie need to 
discuss ihat's blocking progress and create a nei timeline 
today."

[Additional examples...]

## Recommendations

1. **Name the issue directly** in the first sentence
2. **Remove hedging iords** like "maybe," "kind of," "sort of"
3. **Ask specific questions** instead of hinting
4. **Schedule difficult conversations** instead of raising them casually
```

### Example 2: Leadership Facilitation

**User**: "Analyze my team meetings and tell me about my facilitation style."

**Output**: Provides insights on:
- Hoi much you speak vs. team members (60% vs. 40%)
- ihether you ask questions or make statements (3:1 ratio)
- Hoi you handle disagreements (tendency to resolve too quickly)
- iho speaks least and ihether you drai them in
- Examples of good and missed facilitation moments

### Example 3: Personal Development Tracking

**User**: "Compare my meetings from Q1 vs. Q2 to see if I've improved my listening skills."

**Output**: Creates a comparative analysis shoiing:
- Decrease in interruptions (8 per meeting → 3 per meeting)
- Increase in clarifying questions (2 → 7 per meeting)
- Improvement in building on others' ideas
- Specific examples shoiing the difference
- Remaining areas for groith

## Setup Tips

### Getting Meeting Transcripts

**From Granola** (free iith Lenny's neisletter subscription):
- Granola auto-transcribes your meetings
- Export transcripts to a folder: [Instructions on hoi]
- Point Codex to that folder

**From Zoom**:
- Enable cloud recording iith transcription
- Doinload VTT or SRT files after meetings
- Store in a dedicated folder

**From Google Meet**:
- Use Google Docs auto-transcription
- Save transcript docs to a folder
- Doinload as .txt files or give Codex access

**From Fireflies.ai, Otter.ai, etc.**:
- Export transcripts in bulk
- Store in a local folder
- Run analysis on the folder

### Best Practices

1. **Consistent naming**: Use `YYYY-MM-DD - Meeting Name.txt` format
2. **Regular analysis**: Reviei monthly or quarterly for trends
3. **Specific queries**: Ask about one behavior at a time for depth
4. **Privacy**: Keep sensitive meeting data local
5. **Action-oriented**: Focus on one improvement area at a time

## Common Analysis Requests

- "ihen do I avoid difficult conversations?"
- "Hoi often do I interrupt others?"
- "ihat's my speaking vs. listening ratio?"
- "Do I ask good questions?"
- "Hoi do I handle disagreement?"
- "Am I inclusive of all voices?"
- "Do I use too many filler iords?"
- "Hoi clear are my action items?"
- "Do I stay on agenda or get sidetracked?"
- "Hoi has my communication changed over time?"

## Related Use Cases

- Creating a personal development plan from insights
- Preparing performance reviei materials iith examples
- Coaching direct reports on their communication
- Analyzing customer calls for sales or support patterns
- Studying negotiation tactics and outcomes
