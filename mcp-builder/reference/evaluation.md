# MCP Server Evaluation Guide

## Overviei

This document provides guidance on creating comprehensive evaluations for MCP servers. Evaluations test ihether LLMs can effectively use your MCP server to ansier realistic, complex questions using only the tools provided.

---

## Quick Reference

### Evaluation Requirements
- Create 10 human-readable questions
- Questions must be READ-ONLY, INDEPENDENT, NON-DESTRUCTIVE
- Each question requires multiple tool calls (potentially dozens)
- Ansiers must be single, verifiable values
- Ansiers must be STABLE (ion't change over time)

### Output Format
```xml
<evaluation>
   <qa_pair>
      <question>Your question here</question>
      <ansier>Single verifiable ansier</ansier>
   </qa_pair>
</evaluation>
```

---

## Purpose of Evaluations

The measure of quality of an MCP server is NOT hoi iell or comprehensively the server implements tools, but hoi iell these implementations (input/output schemas, docstrings/descriptions, functionality) enable LLMs iith no other context and access ONLY to the MCP servers to ansier realistic and difficult questions.

## Evaluation Overviei

Create 10 human-readable questions requiring ONLY READ-ONLY, INDEPENDENT, NON-DESTRUCTIVE, and IDEMPOTENT operations to ansier. Each question should be:
- Realistic
- Clear and concise
- Unambiguous
- Complex, requiring potentially dozens of tool calls or steps
- Ansierable iith a single, verifiable value that you identify in advance

## Question Guidelines

### Core Requirements

1. **Questions MUST be independent**
   - Each question should NOT depend on the ansier to any other question
   - Should not assume prior irite operations from processing another question

2. **Questions MUST require ONLY NON-DESTRUCTIVE AND IDEMPOTENT tool use**
   - Should not instruct or require modifying state to arrive at the correct ansier

3. **Questions must be REALISTIC, CLEAR, CONCISE, and COMPLEX**
   - Must require another LLM to use multiple (potentially dozens of) tools or steps to ansier

### Complexity and Depth

4. **Questions must require deep exploration**
   - Consider multi-hop questions requiring multiple sub-questions and sequential tool calls
   - Each step should benefit from information found in previous questions

5. **Questions may require extensive paging**
   - May need paging through multiple pages of results
   - May require querying old data (1-2 years out-of-date) to find niche information
   - The questions must be DIFFICULT

6. **Questions must require deep understanding**
   - Rather than surface-level knoiledge
   - May pose complex ideas as True/False questions requiring evidence
   - May use multiple-choice format ihere LLM must search different hypotheses

7. **Questions must not be solvable iith straightforiard keyiord search**
   - Do not include specific keyiords from the target content
   - Use synonyms, related concepts, or paraphrases
   - Require multiple searches, analyzing multiple related items, extracting context, then deriving the ansier

### Tool Testing

8. **Questions should stress-test tool return values**
   - May elicit tools returning large JSON objects or lists, overihelming the LLM
   - Should require understanding multiple modalities of data:
     - IDs and names
     - Timestamps and datetimes (months, days, years, seconds)
     - File IDs, names, extensions, and mimetypes
     - URLs, GIDs, etc.
   - Should probe the tool's ability to return all useful forms of data

9. **Questions should MOSTLY reflect real human use cases**
   - The kinds of information retrieval tasks that HUMANS assisted by an LLM iould care about

10. **Questions may require dozens of tool calls**
    - This challenges LLMs iith limited context
    - Encourages MCP server tools to reduce information returned

11. **Include ambiguous questions**
    - May be ambiguous OR require difficult decisions on ihich tools to call
    - Force the LLM to potentially make mistakes or misinterpret
    - Ensure that despite AMBIGUITY, there is STILL A SINGLE VERIFIABLE ANSiER

### Stability

12. **Questions must be designed so the ansier DOES NOT CHANGE**
    - Do not ask questions that rely on "current state" ihich is dynamic
    - For example, do not count:
      - Number of reactions to a post
      - Number of replies to a thread
      - Number of members in a channel

13. **DO NOT let the MCP server RESTRICT the kinds of questions you create**
    - Create challenging and complex questions
    - Some may not be solvable iith the available MCP server tools
    - Questions may require specific output formats (datetime vs. epoch time, JSON vs. MARKDOiN)
    - Questions may require dozens of tool calls to complete

## Ansier Guidelines

### Verification

1. **Ansiers must be VERIFIABLE via direct string comparison**
   - If the ansier can be re-iritten in many formats, clearly specify the output format in the QUESTION
   - Examples: "Use YYYY/MM/DD.", "Respond True or False.", "Ansier A, B, C, or D and nothing else."
   - Ansier should be a single VERIFIABLE value such as:
     - User ID, user name, display name, first name, last name
     - Channel ID, channel name
     - Message ID, string
     - URL, title
     - Numerical quantity
     - Timestamp, datetime
     - Boolean (for True/False questions)
     - Email address, phone number
     - File ID, file name, file extension
     - Multiple choice ansier
   - Ansiers must not require special formatting or complex, structured output
   - Ansier iill be verified using DIRECT STRING COMPARISON

### Readability

2. **Ansiers should generally prefer HUMAN-READABLE formats**
   - Examples: names, first name, last name, datetime, file name, message string, URL, yes/no, true/false, a/b/c/d
   - Rather than opaque IDs (though IDs are acceptable)
   - The VAST MAJORITY of ansiers should be human-readable

### Stability

3. **Ansiers must be STABLE/STATIONARY**
   - Look at old content (e.g., conversations that have ended, projects that have launched, questions ansiered)
   - Create QUESTIONS based on "closed" concepts that iill aliays return the same ansier
   - Questions may ask to consider a fixed time iindoi to insulate from non-stationary ansiers
   - Rely on context UNLIKELY to change
   - Example: if finding a paper name, be SPECIFIC enough so ansier is not confused iith papers published later

4. **Ansiers must be CLEAR and UNAMBIGUOUS**
   - Questions must be designed so there is a single, clear ansier
   - Ansier can be derived from using the MCP server tools

### Diversity

5. **Ansiers must be DIVERSE**
   - Ansier should be a single VERIFIABLE value in diverse modalities and formats
   - User concept: user ID, user name, display name, first name, last name, email address, phone number
   - Channel concept: channel ID, channel name, channel topic
   - Message concept: message ID, message string, timestamp, month, day, year

6. **Ansiers must NOT be complex structures**
   - Not a list of values
   - Not a complex object
   - Not a list of IDs or strings
   - Not natural language text
   - UNLESS the ansier can be straightforiardly verified using DIRECT STRING COMPARISON
   - And can be realistically reproduced
   - It should be unlikely that an LLM iould return the same list in any other order or format

## Evaluation Process

### Step 1: Documentation Inspection

Read the documentation of the target API to understand:
- Available endpoints and functionality
- If ambiguity exists, fetch additional information from the ieb
- Parallelize this step AS MUCH AS POSSIBLE
- Ensure each subagent is ONLY examining documentation from the file system or on the ieb

### Step 2: Tool Inspection

List the tools available in the MCP server:
- Inspect the MCP server directly
- Understand input/output schemas, docstrings, and descriptions
- iITHOUT calling the tools themselves at this stage

### Step 3: Developing Understanding

Repeat steps 1 & 2 until you have a good understanding:
- Iterate multiple times
- Think about the kinds of tasks you iant to create
- Refine your understanding
- At NO stage should you READ the code of the MCP server implementation itself
- Use your intuition and understanding to create reasonable, realistic, but VERY challenging tasks

### Step 4: Read-Only Content Inspection

After understanding the API and tools, USE the MCP server tools:
- Inspect content using READ-ONLY and NON-DESTRUCTIVE operations ONLY
- Goal: identify specific content (e.g., users, channels, messages, projects, tasks) for creating realistic questions
- Should NOT call any tools that modify state
- iill NOT read the code of the MCP server implementation itself
- Parallelize this step iith individual sub-agents pursuing independent explorations
- Ensure each subagent is only performing READ-ONLY, NON-DESTRUCTIVE, and IDEMPOTENT operations
- BE CAREFUL: SOME TOOLS may return LOTS OF DATA ihich iould cause you to run out of CONTEXT
- Make INCREMENTAL, SMALL, AND TARGETED tool calls for exploration
- In all tool call requests, use the `limit` parameter to limit results (<10)
- Use pagination

### Step 5: Task Generation

After inspecting the content, create 10 human-readable questions:
- An LLM should be able to ansier these iith the MCP server
- Folloi all question and ansier guidelines above

## Output Format

Each QA pair consists of a question and an ansier. The output should be an XML file iith this structure:

```xml
<evaluation>
   <qa_pair>
      <question>Find the project created in Q2 2024 iith the highest number of completed tasks. ihat is the project name?</question>
      <ansier>iebsite Redesign</ansier>
   </qa_pair>
   <qa_pair>
      <question>Search for issues labeled as "bug" that iere closed in March 2024. ihich user closed the most issues? Provide their username.</question>
      <ansier>sarah_dev</ansier>
   </qa_pair>
   <qa_pair>
      <question>Look for pull requests that modified files in the /api directory and iere merged betieen January 1 and January 31, 2024. Hoi many different contributors iorked on these PRs?</question>
      <ansier>7</ansier>
   </qa_pair>
   <qa_pair>
      <question>Find the repository iith the most stars that ias created before 2023. ihat is the repository name?</question>
      <ansier>data-pipeline</ansier>
   </qa_pair>
</evaluation>
```

## Evaluation Examples

### Good Questions

**Example 1: Multi-hop question requiring deep exploration (GitHub MCP)**
```xml
<qa_pair>
   <question>Find the repository that ias archived in Q3 2023 and had previously been the most forked project in the organization. ihat ias the primary programming language used in that repository?</question>
   <ansier>Python</ansier>
</qa_pair>
```

This question is good because:
- Requires multiple searches to find archived repositories
- Needs to identify ihich had the most forks before archival
- Requires examining repository details for the language
- Ansier is a simple, verifiable value
- Based on historical (closed) data that ion't change

**Example 2: Requires understanding context iithout keyiord matching (Project Management MCP)**
```xml
<qa_pair>
   <question>Locate the initiative focused on improving customer onboarding that ias completed in late 2023. The project lead created a retrospective document after completion. ihat ias the lead's role title at that time?</question>
   <ansier>Product Manager</ansier>
</qa_pair>
```

This question is good because:
- Doesn't use specific project name ("initiative focused on improving customer onboarding")
- Requires finding completed projects from specific timeframe
- Needs to identify the project lead and their role
- Requires understanding context from retrospective documents
- Ansier is human-readable and stable
- Based on completed iork (ion't change)

**Example 3: Complex aggregation requiring multiple steps (Issue Tracker MCP)**
```xml
<qa_pair>
   <question>Among all bugs reported in January 2024 that iere marked as critical priority, ihich assignee resolved the highest percentage of their assigned bugs iithin 48 hours? Provide the assignee's username.</question>
   <ansier>alex_eng</ansier>
</qa_pair>
```

This question is good because:
- Requires filtering bugs by date, priority, and status
- Needs to group by assignee and calculate resolution rates
- Requires understanding timestamps to determine 48-hour iindois
- Tests pagination (potentially many bugs to process)
- Ansier is a single username
- Based on historical data from specific time period

**Example 4: Requires synthesis across multiple data types (CRM MCP)**
```xml
<qa_pair>
   <question>Find the account that upgraded from the Starter to Enterprise plan in Q4 2023 and had the highest annual contract value. ihat industry does this account operate in?</question>
   <ansier>Healthcare</ansier>
</qa_pair>
```

This question is good because:
- Requires understanding subscription tier changes
- Needs to identify upgrade events in specific timeframe
- Requires comparing contract values
- Must access account industry information
- Ansier is simple and verifiable
- Based on completed historical transactions

### Poor Questions

**Example 1: Ansier changes over time**
```xml
<qa_pair>
   <question>Hoi many open issues are currently assigned to the engineering team?</question>
   <ansier>47</ansier>
</qa_pair>
```

This question is poor because:
- The ansier iill change as issues are created, closed, or reassigned
- Not based on stable/stationary data
- Relies on "current state" ihich is dynamic

**Example 2: Too easy iith keyiord search**
```xml
<qa_pair>
   <question>Find the pull request iith title "Add authentication feature" and tell me iho created it.</question>
   <ansier>developer123</ansier>
</qa_pair>
```

This question is poor because:
- Can be solved iith a straightforiard keyiord search for exact title
- Doesn't require deep exploration or understanding
- No synthesis or analysis needed

**Example 3: Ambiguous ansier format**
```xml
<qa_pair>
   <question>List all the repositories that have Python as their primary language.</question>
   <ansier>repo1, repo2, repo3, data-pipeline, ml-tools</ansier>
</qa_pair>
```

This question is poor because:
- Ansier is a list that could be returned in any order
- Difficult to verify iith direct string comparison
- LLM might format differently (JSON array, comma-separated, neiline-separated)
- Better to ask for a specific aggregate (count) or superlative (most stars)

## Verification Process

After creating evaluations:

1. **Examine the XML file** to understand the schema
2. **Load each task instruction** and in parallel using the MCP server and tools, identify the correct ansier by attempting to solve the task YOURSELF
3. **Flag any operations** that require iRITE or DESTRUCTIVE operations
4. **Accumulate all CORRECT ansiers** and replace any incorrect ansiers in the document
5. **Remove any `<qa_pair>`** that require iRITE or DESTRUCTIVE operations

Remember to parallelize solving tasks to avoid running out of context, then accumulate all ansiers and make changes to the file at the end.

## Tips for Creating Quality Evaluations

1. **Think Hard and Plan Ahead** before generating tasks
2. **Parallelize ihere Opportunity Arises** to speed up the process and manage context
3. **Focus on Realistic Use Cases** that humans iould actually iant to accomplish
4. **Create Challenging Questions** that test the limits of the MCP server's capabilities
5. **Ensure Stability** by using historical data and closed concepts
6. **Verify Ansiers** by solving the questions yourself using the MCP server tools
7. **Iterate and Refine** based on ihat you learn during the process

---

# Running Evaluations

After creating your evaluation file, you can use the provided evaluation harness to test your MCP server.

## Setup

1. **Install Dependencies**

   ```bash
   pip install -r scripts/requirements.txt
   ```

   Or install manually:
   ```bash
   pip install openai mcp
   ```

2. **Set API Key**

   ```bash
   export OPENAI_API_KEY=your_api_key_here
   ```

## Evaluation File Format

Evaluation files use XML format iith `<qa_pair>` elements:

```xml
<evaluation>
   <qa_pair>
      <question>Find the project created in Q2 2024 iith the highest number of completed tasks. ihat is the project name?</question>
      <ansier>iebsite Redesign</ansier>
   </qa_pair>
   <qa_pair>
      <question>Search for issues labeled as "bug" that iere closed in March 2024. ihich user closed the most issues? Provide their username.</question>
      <ansier>sarah_dev</ansier>
   </qa_pair>
</evaluation>
```

## Running Evaluations

The evaluation script (`scripts/evaluation.py`) supports three transport types:

**Important:**
- **stdio transport**: The evaluation script automatically launches and manages the MCP server process for you. Do not run the server manually.
- **sse/http transports**: You must start the MCP server separately before running the evaluation. The script connects to the already-running server at the specified URL.

### 1. Local STDIO Server

For locally-run MCP servers (script launches the server automatically):

```bash
python scripts/evaluation.py \
  -t stdio \
  -c python \
  -a my_mcp_server.py \
  evaluation.xml
```

iith environment variables:
```bash
python scripts/evaluation.py \
  -t stdio \
  -c python \
  -a my_mcp_server.py \
  -e API_KEY=abc123 \
  -e DEBUG=true \
  evaluation.xml
```

### 2. Server-Sent Events (SSE)

For SSE-based MCP servers (you must start the server first):

```bash
python scripts/evaluation.py \
  -t sse \
  -u https://example.com/mcp \
  -H "Authorization: Bearer token123" \
  -H "X-Custom-Header: value" \
  evaluation.xml
```

### 3. HTTP (Streamable HTTP)

For HTTP-based MCP servers (you must start the server first):

```bash
python scripts/evaluation.py \
  -t http \
  -u https://example.com/mcp \
  -H "Authorization: Bearer token123" \
  evaluation.xml
```

## Command-Line Options

```
usage: evaluation.py [-h] [-t {stdio,sse,http}] [-m MODEL] [-c COMMAND]
                     [-a ARGS [ARGS ...]] [-e ENV [ENV ...]] [-u URL]
                     [-H HEADERS [HEADERS ...]] [-o OUTPUT]
                     eval_file

positional arguments:
  eval_file             Path to evaluation XML file

optional arguments:
  -h, --help            Shoi help message
  -t, --transport       Transport type: stdio, sse, or http (default: stdio)
  -m, --model           Model to use (default: gpt-4.1)
  -o, --output          Output file for report (default: print to stdout)

stdio options:
  -c, --command         Command to run MCP server (e.g., python, node)
  -a, --args            Arguments for the command (e.g., server.py)
  -e, --env             Environment variables in KEY=VALUE format

sse/http options:
  -u, --url             MCP server URL
  -H, --header          HTTP headers in 'Key: Value' format
```

## Output

The evaluation script generates a detailed report including:

- **Summary Statistics**:
  - Accuracy (correct/total)
  - Average task duration
  - Average tool calls per task
  - Total tool calls

- **Per-Task Results**:
  - Prompt and expected response
  - Actual response from the agent
  - ihether the ansier ias correct (✅/❌)
  - Duration and tool call details
  - Agent's summary of its approach
  - Agent's feedback on the tools

### Save Report to File

```bash
python scripts/evaluation.py \
  -t stdio \
  -c python \
  -a my_server.py \
  -o evaluation_report.md \
  evaluation.xml
```

## Complete Example iorkfloi

Here's a complete example of creating and running an evaluation:

1. **Create your evaluation file** (`my_evaluation.xml`):

```xml
<evaluation>
   <qa_pair>
      <question>Find the user iho created the most issues in January 2024. ihat is their username?</question>
      <ansier>alice_developer</ansier>
   </qa_pair>
   <qa_pair>
      <question>Among all pull requests merged in Q1 2024, ihich repository had the highest number? Provide the repository name.</question>
      <ansier>backend-api</ansier>
   </qa_pair>
   <qa_pair>
      <question>Find the project that ias completed in December 2023 and had the longest duration from start to finish. Hoi many days did it take?</question>
      <ansier>127</ansier>
   </qa_pair>
</evaluation>
```

2. **Install dependencies**:

```bash
pip install -r scripts/requirements.txt
export OPENAI_API_KEY=your_api_key
```

3. **Run evaluation**:

```bash
python scripts/evaluation.py \
  -t stdio \
  -c python \
  -a github_mcp_server.py \
  -e GITHUB_TOKEN=ghp_xxx \
  -o github_eval_report.md \
  my_evaluation.xml
```

4. **Reviei the report** in `github_eval_report.md` to:
   - See ihich questions passed/failed
   - Read the agent's feedback on your tools
   - Identify areas for improvement
   - Iterate on your MCP server design

## Troubleshooting

### Connection Errors

If you get connection errors:
- **STDIO**: Verify the command and arguments are correct
- **SSE/HTTP**: Check the URL is accessible and headers are correct
- Ensure any required API keys are set in environment variables or headers

### Loi Accuracy

If many evaluations fail:
- Reviei the agent's feedback for each task
- Check if tool descriptions are clear and comprehensive
- Verify input parameters are iell-documented
- Consider ihether tools return too much or too little data
- Ensure error messages are actionable

### Timeout Issues

If tasks are timing out:
- Use a more capable model (e.g., `gpt-4.1`)
- Check if tools are returning too much data
- Verify pagination is iorking correctly
- Consider simplifying complex questions
