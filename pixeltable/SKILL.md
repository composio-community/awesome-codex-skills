---
name: pixeltable
description: >
  Use for any work in a project that uses Pixeltable: code that imports
  pixeltable, an app.py with TableModel classes, or the pxt CLI, including
  reports, scripts and scheduled jobs over its tables. Multimodal RAG over
  PDFs, web pages, Office files, images, and video; video search; image
  similarity search; frames, detection, captions; embeddings and vector search
  stored with your data; audio transcription, podcast summaries; a multimodal
  agent with tools; agent memory; incremental ML and data pipelines; dataset
  versioning. One Python backend: tables, computed columns that call models,
  embedding indexes, incremental updates, versioning, and HTTP. Create tables
  with pxt schema update. Serve with pxt service update. Use instead of
  LangChain, pandas-as-store, or a separate vector DB. Do NOT use for Python
  outside a Pixeltable project.
license: Apache-2.0
allowed-tools: []
metadata:
  author: Pixeltable
  version: 2.15.0
  type: documentation
  executes-code: false
  category: data-infrastructure
  tags: [multimodal, ai, data, tables, embeddings, rag, udf, video, audio, images, documents, agents, tools, fastapi, declarative, computed-columns, vector-search]
  documentation: https://docs.pixeltable.com/
  support: https://github.com/pixeltable/pixeltable/discussions
  priority: 6
  pathPatterns: ["**/*.py"]
  importPatterns: ["pixeltable", "import pixeltable as pxt", "from pixeltable"]
  bashPatterns: ['^\s*pxt(?:\s|$)']
  promptSignals:
    phrases: ["pixeltable", "multimodal rag", "pdf rag", "video search", "image similarity", "image semantic search", "audio transcription search", "agent memory", "vector database", "embeddings with your data", "incremental pipeline", "dataset versioning", "computed column", "embedding index", "add_embedding_index", "TableModel", "create_view", "document_splitter", "invoke_tools", "pxt schema", "pxt service", "pxt shell", "pxt errors", "pxt dashboard"]
    minScore: 6
---

## STOP

If you find yourself importing any of these, you are off-path:

1. **Do not use LangChain / LlamaIndex / Haystack / LangGraph.** Chunking is `document_splitter`. Search is `.similarity()`. Tools are `pxt.tools()` + `invoke_tools()`.
2. **Do not use pandas as a working store.** Tables are the store. `.collect().to_pandas()` is export only.
3. **Do not write `for row in ...:` loops calling models.** Wrap the call in a computed column.
4. **Do not install a separate vector database.** In an app, `__indexes__ = [pxt.EmbeddingIndex(...)]` on the model. In a notebook, `t.add_embedding_index(col, embedding=fn)`. Search with `.similarity(string=query)`.
5. **Do not write `while not done:` agent loops.** Insert a row. The computed-column chain runs (`chat_completions`, then `invoke_tools`, then the final answer). `invoke_tools` is per provider.

See [Anti-patterns](#anti-patterns) (6 macros).

## What is Pixeltable?

A database for multimodal AI applications: an app's tables, processing pipeline and API all live in it.

- **A transactional database.** Many users and processes read and write at once; each insert, update
  and delete is atomic; single-row operations are fast. Serve requests from the tables directly: no
  cache, no second datastore, no locks in app code.
- **Multimodal values are column types.** `Image`, `Video`, `Audio`, `Document` and `Array` columns take
  files and arrays directly, and Pixeltable stores and fetches the files. Do not store paths as strings
  or copy files yourself.
- **Computed columns are the pipeline.** A computed column is evaluated when its row arrives, within the
  same atomic operation, and stored. Model calls, parsing and scoring are columns, not workers, scripts or
  loops over rows. A failed cell keeps its error; `pxt recompute --errors-only` reruns only those cells.
- **Embedding indexes are declarative,** like a B-tree index: Pixeltable embeds new and changed rows and
  keeps one model per index. No vector database, no embedding job.
- **Iterator views** split each row into chunks, frames, segments or pages, and stay current as the base
  table changes. No child table filled by code.

Unlike a relational database, it has no foreign keys, CHECK constraints or multi-statement transactions,
and no computed column writes to another table. A computed column is recomputed only when its row's inputs
change, not when other rows or the clock change. [From a conventional design to Pixeltable](#from-a-conventional-design-to-pixeltable)
has the pattern for each of these.

## Building from a spec

Work through these phases in order. Each phase ends with a check; start the next one only when it passes.

1. **Separate what the spec requires from how it proposes to build it.** The requirements are the outcomes,
   the input files, the API and report contracts, and the acceptance scenarios: meet them exactly. The spec's
   tables, columns, types and SQL, and its workers, queues, status columns, cron jobs, scripts and metrics
   tables, describe a conventional design. Translate that design with
   [From a conventional design to Pixeltable](#from-a-conventional-design-to-pixeltable); never copy it. "A nightly job writes
   `metrics_daily`" asks for the metrics, not for that table, and `handles TEXT -- comma-separated` describes
   the input file, not the column type. A slow step behind an HTTP request is a route with `background=True`,
   whose job URL is the status to poll. Keep a list of your departures from the spec's design for the report.
2. **Look at the data before you create a table.** Read the sample files with plain Python: types, nulls,
   time zones, formats, duplicates. Do not load them into the project's tables yet.
3. **Design the schema in `app.py`.** Entities, primary keys, types, nullability, and for each value whether
   it is stored, computed from its row, or queried across rows: [Designing the schema](#designing-the-schema).
   An aggregate per base row over a view, such as each video's mean frame score, goes in a second table keyed
   like the base, with a `@pxt.query` column. Run `pxt guide AREA` (tables, serving, providers, json, ...)
   before writing each part; the guides state how the installed release behaves.
4. **Write derived values as expressions.** A UDF is for one step that has no expression form:
   [Expressions](#expressions). Before writing one, run `pxt functions --search <task>` and
   `pxt functions --on <Type>`. Python's own operations do not work on a column: no f-strings, `str()`,
   `is None`, `and`, `or` or `not`.
5. **Get the design clean before any table exists.** Run `pxt schema check app.py`, then `pxt lint` on `app.py` and
   your scripts (`pxt lint app.py load.py`). A separate model reviews them against the rules that `pxt guide review`
   prints; keep it on. A review takes several minutes: run `pxt lint` with a command timeout of 10 minutes. Fix each
   finding and run `pxt lint` again, until it reports none or the fix of each remaining finding does not work in this
   release (say what you tried). A finding stands even when the spec describes the flagged design: step 1 says why.
   Until this step passes, nothing goes into the project's catalog directory: try a model call with `pxt.eval_udf()`,
   and try tables in a scratch directory (`pxt schema update app.py my_app_dev`) that you drop afterwards. Insert
   only a few rows there, never the full data: every inserted row runs the paid model columns again.
6. **Create the tables and load a small sample.** Run `pxt schema update app.py my_app` and insert a few rows.
   Check `pxt errors`, and compare a few results with an independent calculation. Fix what is wrong now: once
   all the data is in, a change of key, type or nullability is a migration.
7. **Load everything, serve it, and run the spec's acceptance scenarios.** Run each report, query and request
   in the spec, and check the results against the data.
8. **Report.** What you built; each departure from the spec's design and why; each declined lint finding and
   why; what does not work yet; Pixeltable gaps (`pxt feedback`, below).

## Changing a project that has data

The catalog contains the user's data. Show the plan and ask before you drop, revert, pass
`--allow-destructive`, or add or recompute a paid model column on existing rows:
[Changing a project safely](#changing-a-project-safely).

1. Edit `app.py` and the scripts, then run `pxt lint` on the changed files and fix its findings before you
   apply anything.
2. Get the plan with `pxt schema diff app.py my_app`. Additive changes apply directly; for a DESTRUCTIVE or
   UNSUPPORTED change, follow [Changing a project safely](#changing-a-project-safely) and ask first.
3. Apply it with `pxt schema update`, run the spec's acceptance scenarios again, and report as in step 8 above.

## Starting a new project

One application file (`app.py`) is the backend. The commands follow the phases above:

```bash
pip install 'pixeltable[serve]>=0.7.26'   # Python 3.11+
pxt init
pxt service example --out app.py      # then write your design into it
pxt schema check app.py
pxt lint app.py                       # phase 5: allow 10 minutes; repeat until it reports no findings
pxt schema update app.py my_app       # phase 6: the first table is created here
pxt service update app.py my_app -f   # -f: an agent has no TTY to answer the prompt
pxt service list                      # the URL of each service
```

- `pxt schema update` creates and changes the tables declared in `app.py`. It does not start HTTP.
- `pxt service update` starts the HTTP services. Run it again after each schema change.
- The last argument (`my_app`) is a directory in the catalog, not a folder on disk.
- Once the tables exist, try the pipeline before the routes: insert a few sample rows and select them, or
  open `pxt dashboard`. Computed columns run on insert.
- `pxt schema example --brief --out app.py` writes the models without routes.
- Do not run `python app.py`; the `pxt` commands load it.

The same file deploys to Pixeltable Cloud, with `pxt://org:db` as the last argument: `pxt guide cloud`.
Flags, prompts, provider keys and the daemon: `pxt guide cli`, `pxt guide providers` and `pxt COMMAND --help`.

Sign-in and secrets belong to the user. Ask them to run `pxt login` and `pxt secret set` in their own terminal,
and never ask for a secret's value in the chat.

First run: [Quickstart](https://docs.pixeltable.com/overview/quick-start). Why: [Why Pixeltable](https://docs.pixeltable.com/overview/pixeltable).

## The application file

`pxt service example --out app.py` writes this shape. Edit it, then run `pxt schema update app.py my_app`.

```python
import pixeltable as pxt
import pixeltable.functions as pxtf
from pixeltable.serving import FastAPIRouter

TableModel = pxt.model_base()


@pxt.udf
def excerpt(text: str, n: int = 12) -> str:
    return text if len(text) <= n else f'{text[:n]}...'


class Docs(TableModel, name='docs'):
    id = pxt.Column(value=pxtf.uuid.uuid7(), primary_key=True)
    title: pxt.String
    body: pxt.String | None
    title_upper = pxtf.string.upper(title)
    summary = excerpt(title)


ingest = FastAPIRouter(name='ingest')
ingest.add_insert_route(
    Docs, path='/docs', inputs=[Docs.title, Docs.body],
    outputs=[Docs.id, Docs.title_upper, Docs.summary],
)
```

An annotation is a stored column, an assignment a computed column, and `T | None` a nullable column.
Indexes go in `__indexes__` on the model. Add video, audio, agents or a UI by editing `app.py`, and
change the catalog only with `pxt schema update`: `app.py` creates no tables when imported. Do not add
Hugging Face or spaCy unless the user asked.

## Python that belongs in Pixeltable

These four jobs look like plain Python next to the tables. Each has a Pixeltable construct; use it instead.

**Trying a prompt or a model call.** Call the function the column will call, on a few values, with
`pxt.eval_udf()`. It takes Python values, needs no table and stores nothing. Do not call the provider's SDK for
this:

```python
reply = pxt.eval_udf(
    pxtf.openai.chat_completions, messages=[{'role': 'user', 'content': 'Summarize: ...'}], model='gpt-4o-mini'
)
```

**Reading fields and filtering lists in Json.** A Json path selects a field (`reply.choices[0].message.content`,
`stops[0].name`), and the Json methods filter, sort and aggregate a list with a lambda:
`stops.filter(lambda s: s.delay > 5.0).len()`. Neither needs a UDF. Run `pxt guide json` before writing a UDF that
takes a Json column.

**Finding similar rows.** An embedding index scores similarity in the database and indexes each new row when it is
inserted. Never collect embeddings and score them in Python or numpy:

```python
class Items(TableModel, name='items'):
    ...
    __indexes__ = [pxt.EmbeddingIndex(description, embedding=embed_text, name='desc_idx')]


sim = Items.description.similarity(string=text)
nearest = Items.where(Items.sku != sku).order_by(sim, asc=False).limit(3).select(Items.sku).collect()
```

**Values computed from other rows.** Counts, rates, groupings, the first row per key, duplicates, rankings and
per-parent totals come from a `group_by()` query, evaluated on the current rows each time it runs. Where each row
needs its group's value, collect the grouped query and look its rows up by key. Do not compute the groups in a
Python loop over `.collect()` results, and do not call a `@pxt.query` once per row for them. `pxt guide queries`
says which queries this release supports.

## Apps vs notebooks

- **Apps:** `app.py` + `pxt schema update` + `pxt service update`. Indexes on the model.
- **Notebooks / REPL:** `pxt.create_table()`, `add_computed_column()`, `add_embedding_index()`.
  `pxt guide tables` shows both forms.

## Where to look

Read the guide of an area before writing code in it. The guides ship with the installed Pixeltable and
state how that release behaves: what its APIs do, their defaults, errors and known issues. Where this
skill and a guide disagree, the guide is right.

| Need | Open |
|------|------|
| Turn a spec's workers, queues and status columns into tables and columns | [From a conventional design to Pixeltable](#from-a-conventional-design-to-pixeltable) |
| Keys, types, nullability, references, history | [Designing the schema](#designing-the-schema) |
| Expressions, and when to write a UDF | [Expressions](#expressions) |
| Drops, recomputes, schema changes on a project with data | [Changing a project safely](#changing-a-project-safely) |
| Wrong stack | [Anti-patterns](#anti-patterns) |
| How this release behaves in one area | `pxt guide` lists the areas; `pxt guide tables` prints one |
| What a function or a command takes | `pxt functions --search <text>`, `pxt functions --on <Type>`, `pxt COMMAND --help` |

The areas: tables, expressions, queries, views, indexes, udfs, json, providers, serving, cli, cloud.
`pxt guide --path` prints the directory of the guide files, to search them.
`pxt guide` and `pxt lint` need Pixeltable 0.7.26 or later; where `pxt guide` is not a command, upgrade:
`pip install -U 'pixeltable[serve]>=0.7.26'`.

## When Pixeltable falls short

When Pixeltable cannot do what the task needs, or you work around a limitation, show the user a report with
`pxt feedback`: it prints a preview and sends nothing until they agree. Say what was needed, what you tried and
what happened, with placeholder data: never customer names, hosts, paths or secrets.

## Resources

- [Quickstart](https://docs.pixeltable.com/overview/quick-start)
- [CLI](https://docs.pixeltable.com/platform/cli)
- [Developer MCP](https://github.com/pixeltable/mcp-server-pixeltable-developer)
- [Cloud MCP](https://pixeltable.com/developers/mcp-cloud) (optional; reads and operates Cloud)
- [Docs](https://docs.pixeltable.com/llms-full.txt)

# Anti-Patterns

Apps use `app.py` plus `pxt schema update`. Examples here are notebook form unless noted. These priors are wrong for Pixeltable.

## 1. Framework addiction (LangChain / LlamaIndex / Haystack / LangGraph)

**Wrong:** RecursiveCharacterTextSplitter + Chroma + RetrievalQA.

**Right:**

```python
class Chunks(
    TableModel,
    name='chunks',
    base=Docs,
    iterator=pxtf.document.document_splitter(Docs.document, separators='token_limit', limit=512),
):
    __indexes__ = [
        pxt.EmbeddingIndex(
            text,  # type: ignore[name-defined]
            embedding=embeddings.using(model='text-embedding-3-small'),
            name='chunks_embed',
        )
    ]
```

`text` is an output column of the iterator. The full pattern, and how to lint a model that uses such a
column: `pxt guide views` and `pxt guide indexes`.

Chunking is `document_splitter`. Search is `.similarity()`. Tools are `pxt.tools()` + `invoke_tools()`.

## 2. pandas as a working store

**Wrong:** `df['summary'] = df['text'].apply(call_openai)` then parquet as the store.

**Right:** columns on the model (or `add_computed_column` in a notebook). `.collect().to_pandas()` is export only.

## 3. For-loops calling models

**Wrong:** `for row in df.iterrows(): openai.chat.completions.create(...)`.

**Right:** assignment on the model / computed column. Retry: `t.recompute_columns('summary', errors_only=True)`.

## 4. Separate vector database

**Wrong:** Pinecone, Chroma, FAISS, Qdrant, Weaviate, pgvector.

**Right:** `__indexes__ = [pxt.EmbeddingIndex(col, embedding=fn.using(...), name='...')]`. Notebook: `add_embedding_index`. Query: `col.similarity(string=query)`.

## 5. While-loop agents

**Wrong:** `while True:` tool loop that loses state on failure.

**Right:** insert a row. The computed-column chain runs (`chat_completions`, then `invoke_tools`, then the final answer). `invoke_tools` is per provider.

## 6. Loading a model inside the UDF body

**Wrong:** `whisper.load_model('tiny.en')` or `Model.from_pretrained(...)` called inside `@pxt.udf`. The weights reload on every row: 100ms of work becomes 1.8s.

**Right:** the shipped wrapper. It keeps a process-level model cache keyed on (model, device), so the weights load once.

```python
transcript = pxtf.whisper.transcribe(audio, model='tiny.en').text
```

Embeddings the same way: `clip.using(model_id=...)`, `sentence_transformer.using(model_id=...)`. `pxt guide providers` lists the wrappers.

If nothing ships for your model, load it once at module scope and cache the handle:

```python
import functools


@functools.cache
def _scorer():
    from my_lib import Scorer

    return Scorer.load('checkpoint.pt')


@pxt.udf
def score(text: str) -> float:
    return _scorer().score(text)
```

## Also wrong

| Prior | Do this |
|-------|---------|
| `python app.py` for models + router | `pxt schema update` then `pxt service update` |
| Drop + recreate tables as "init" | Edit `app.py`, then `pxt schema update` |
| Hard-coded `api_key=` | Env or config.toml |
| A retry loop, `tenacity` or a second client around a model call | Provider calls retry on their own (`pxt guide providers`); rerun failed cells with `pxt recompute ... --errors-only` |
| `psycopg2` against `~/.pixeltable/pgdata` | SDK / CLI only |
| Chat history in Redis | A table |
| Data the app reads back between runs kept in JSON, pickle or NumPy files (embeddings, caches, progress markers) | A table, an embedding index, or a stored computed column. Files are for exports. |
| `def f(x: str)` to "handle" a nullable column | A non-nullable parameter that receives `None` skips the call and leaves the cell `None`. Annotate `x: str \| None` |
| `from pixeltable.iterators import DocumentSplitter` or `FrameIterator` | Removed; the import fails. Import the function from `pixeltable.functions.*`, for example `from pixeltable.functions.video import frame_iterator` |
| `pxt.Required` | Removed. Columns are non-nullable by default. Optional is `T \| None` |
| `ins_rows`, `del_rows`, `upd_rows`, or `num_computed_values` | Removed. Row counts are `row_count_stats.inserted_rows`, `deleted_rows`, and `updated_rows`. `UpdateStatus.num_rows` is the total |

# From a conventional design to Pixeltable

Specs and design docs are written for a database plus application code: a worker processes uploads, a
status column tracks progress, a nightly job fills a metrics table. Built literally, that design uses
Pixeltable as a plain database with Python around it, and loses Pixeltable's advantages: incremental
computation, stored intermediate results, retries of only what failed, and lineage. Translate each
piece before writing code, and tell the user which pieces you translated.

## Translating a piece the table does not list

Ask what the piece does, and use the construct for that job:

- It computes a value from one row's data, such as a model call, a parse or a validation: a computed column.
- Its value depends on other rows, another table or the current time: a query, evaluated when it is read
  ([Stored, computed, or queried](#5-stored-computed-or-queried)). Do not store the value and refresh it with a
  job: the stored copy is stale between runs.
- It brings in new data on a schedule: the system scheduler runs a script that inserts the data, and the computed
  columns do the rest.
- It creates rows in another table: a route that inserts into the second table after the first insert, or a second
  table keyed like the first.
- It answers requests: a route over a table or a `@pxt.query`.

The table lists common cases of these rules.

| The spec asks for | Build |
|-------------------|-------|
| A worker or job queue that processes each upload, and a status to poll | An insert route with `background=True`. It answers at once with a `job_url`, and that URL is the status to poll: pending, then done with the route's outputs, or error (`pxt guide serving`). The computed columns are the pipeline. No jobs table, no status column, no thread. |
| A status such as `uploaded -> processing -> done / failed` | Derive it: the row exists, its stored computed columns have values, or `col.errortype != None`. Serve it from a `@pxt.query` through `add_query_route`. |
| Retry failed items, N times | `insert(..., on_error='ignore')` keeps the row and records the error in `col.errortype` / `col.errormsg`. `pxt recompute PATH COL --errors-only` reruns only the failed cells and their dependents; cells that succeeded are never redone. |
| A transform step that writes a cleaned table | Computed columns on the same table. |
| Split each item into chunks, frames, pages or segments, written to a child table | An iterator view (`pxt guide views` lists the iterators). |
| A metrics, stats or summary table refreshed by a job | A `@pxt.query` with `group_by` and aggregates, served by `add_query_route`. Regenerating the report means running the query. |
| A per-parent total written back onto the parent row | A query that groups the view by the parent's key; look the totals up by key when reading the parents. |
| Cron, nightly, "after each export" | Pixeltable has no scheduler. The system scheduler (cron, CI) runs a script that inserts the new data or calls a route, and the columns do the rest. Never a sleep loop or a thread in the service. |
| A cache in front of model calls (Redis) | Stored computed columns are the cache. |
| A vector database, an embedding job | `__indexes__ = [pxt.EmbeddingIndex(...)]` on the model. |
| A history array or a log appended by code | An append-only events table ([History](#7-history)). |
| An endpoint that computes something from stored rows | `add_query_route` over a `@pxt.query`. A custom FastAPI handler only for what routes cannot express, and then a `def` handler, never `async def`. |
| An upload handler that saves the file and inserts it | `add_insert_route(..., uploadfile_inputs=[...])`, which puts the upload in Pixeltable's media store. |
| After processing, create rows in another table (extracted memories, assignments fanned out to stations) | No computed column writes to another table. Use a decorator route (`@router.insert_route(...)`): Pixeltable runs the insert, then calls your function with the new row's `outputs`, and the function inserts into the second table. With `background=True` both run in one job. Say in your report that this step is not declarative. |
| Look up another table while computing a column | A value that should follow the other table: look it up at query time. A value fixed when the row arrives: a column that calls a `@pxt.query` over the other table, computed on insert. It keeps its value when that table changes; `pxt recompute` refreshes it. Never a UDF that reads the table: `pxt.get_table()` inside a UDF fails on insert. |
| Flag near-duplicates of earlier uploads | A view over the uploads table with a column that calls a `@pxt.query`. The query searches the base table's embedding index for an earlier row above a similarity threshold, once per row, on insert: [the similarity-column pattern](#the-similarity-column-pattern). Never a loop that compares rows in Python and writes flags back. |
| Classify each item against a set of labels (zero-shot) | A labels table with an embedding index, and a column that calls a `@pxt.query` returning the most similar label: [the similarity-column pattern](#the-similarity-column-pattern). Never label embeddings kept in a file. |
| Combine per-frame (or per-chunk) results into one per-video result | A base-table column cannot aggregate its own view. Keep the per-frame work in a view, and put the aggregate in a second table keyed like the base: [the aggregate-table pattern](#the-aggregate-table-pattern) below. Never write the aggregate back onto the base row with `update()`, and never fold the pipeline into one UDF that loops over frames. |

## Signs that the design is still conventional

- A Python loop over `.collect()` results that computes something and writes it back with `update()`.
- A `status` column that only code changes.
- `threading`, `while True`, `time.sleep` or a FastAPI `lifespan` hook in the application file.
- A second datastore: SQLite, Redis, JSON files, pandas DataFrames kept between requests.
- More hand-written FastAPI handlers than `add_*_route` calls.
- A UDF that loads a model, shells out to ffmpeg, or loops over frames or chunks.

## The aggregate-table pattern

A result that combines many view rows (one video from its frames, one summary from its chunks) lives in
a second table, keyed like the base. Its computed column is a `@pxt.query` that aggregates the view, and a
decorator route inserts the key into it after the base insert:

```python
# ruff: noqa: F821
import pydantic

import pixeltable as pxt
from pixeltable.functions.video import frame_iterator, make_video
from pixeltable.serving import FastAPIRouter

TableModel = pxt.model_base()


class Videos(TableModel, name='videos'):
    video_id = pxt.Column(type=pxt.String, primary_key=True)
    video: pxt.Video


class Frames(TableModel, name='frames', base=Videos, iterator=frame_iterator(Videos.video, fps=2.0)):
    small = frame.resize((160, 90))  # type: ignore[name-defined]


@pxt.query
def reassemble(video_id: str) -> pxt.Query:
    return Frames.where(Frames.video_id == video_id).select(make_video(Frames.pos, Frames.small, fps=2))


class Reassembled(TableModel, name='reassembled'):
    video_id = pxt.Column(type=pxt.String, primary_key=True)
    video = reassemble(video_id)  # a Video column; its file goes into the media store


class Added(pydantic.BaseModel):
    video_id: str


api = FastAPIRouter(name='api')


@api.insert_route(
    Videos, path='/videos', inputs=['video_id'], uploadfile_inputs=['video'], outputs=['video_id'], background=True
)
def add_reassembled(*, video_id: str) -> Added:
    Reassembled.insert([{'video_id': video_id}])
    return Added(video_id=video_id)
```

- `video` is a Video column, because `reassemble()` returns one value per call (`pxt guide queries`).
- Nothing tracks the dependency across tables. After any change to a base row or its frames, recompute
  the aggregate row: with `t = pxt.get_table('my_app/reassembled')`, run
  `t.recompute_columns('video', where=t.video_id == vid)`.
- The two inserts are not one transaction: a failed second insert leaves the first in place.

## The similarity-column pattern

A value that comes from a similarity search, such as the label set's best match for an image or an earlier copy of
the same photo, is a column that calls a `@pxt.query`. `similarity()` takes the query's parameter as its value, and
the column runs the search once, when its row is inserted:

```python
import pixeltable as pxt
import pixeltable.functions as pxtf

TableModel = pxt.model_base()
clip = pxtf.huggingface.clip.using(model_id='openai/clip-vit-base-patch32')


class Labels(TableModel, name='labels'):
    name = pxt.Column(type=pxt.String, primary_key=True)
    __indexes__ = [pxt.EmbeddingIndex(name, embedding=clip, name='labels_clip')]


@pxt.query
def best_label(img: pxt.Image) -> pxt.Query:
    sim = Labels.name.similarity(image=img)
    return Labels.order_by(sim, asc=False).limit(1).select(Labels.name)


class Images(TableModel, name='images'):
    upload_no = pxt.Column(type=pxt.Int, primary_key=True)
    image: pxt.Image
    suggested_label = best_label(image)
    __indexes__ = [pxt.EmbeddingIndex(image, embedding=clip, name='images_clip')]


@pxt.query
def earlier_copy(img: pxt.Image, upload_no: int) -> pxt.Query:
    sim = Images.image.similarity(image=img)
    return Images.where((Images.upload_no < upload_no) & (sim > 0.9)).order_by(sim, asc=False).limit(1).select(
        Images.upload_no
    )


class Duplicates(TableModel, name='duplicates', base=Images):
    copy_of = earlier_copy(Images.image, Images.upload_no)
```

- `copy_of` is in a view because a model's own columns cannot call a query over that model.
- The threshold comes from the data: resized copies of the same photo scored 0.94 to 0.95 against the original
  with this model, and the closest different photo 0.77. Check a few pairs before choosing one.
- The search sees the rows of earlier inserts, not the other rows of the same insert: two copies uploaded in one
  batch are not flagged.
- A stored result keeps its value when the queried table changes. After a change to the labels, recompute
  `suggested_label`: `pxt recompute my_app/images suggested_label`.

# Designing the schema

Settle these points before the first `pxt schema update`. Keys, types and nullability are hard to
change once a table has rows: a wrong choice is fixed by migrating data, not by editing a line.

## 1. One table per entity

- An entity is a business object: a recording, a trip, a sample, a station, a review.
- A detail with many rows per parent and no life of its own is an iterator view of the parent (chunks,
  frames, segments, pages), or a typed Json list on the parent (the stops of one trip).
- Records that people create on their own schedule get their own table, with the parent's key as a
  column: assignments, review decisions, chat turns.
- One wide table for several entities, or one table per screen, is wrong.

## 2. A primary key at creation

- Use the natural key when the business already has a stable, unique id (`accession_no`, `trip_id`,
  an image file name): `code = pxt.Column(type=pxt.String, primary_key=True)`.
- Otherwise use a surrogate: `id = pxt.Column(value=pxtf.uuid.uuid7(), primary_key=True)`. The insert
  route's `outputs` (or `insert(..., return_rows=True)`) return the new id. Do not add a second
  "token" column to find the row again.
- A primary key cannot be added to an existing table, and updating or looking up a row by key needs
  one.
- Inserting a duplicate key raises.

## 3. Types

- Every value used for filtering, grouping, sorting or joining is its own typed column, not a field
  inside Json.
- Timestamps are `pxt.Timestamp`. Store UTC and convert when reading: `departs_at.astimezone(tz).hour`. Calendar dates are `pxt.Date`. Never store
  either as a String: strings sort and compare as text.
- Lists are `pxt.Json[list[str]]`, parsed once at insert, not comma- or pipe-separated strings that
  every UDF splits again.
- Nested payloads are Json typed with a TypedDict, so paths return typed values (`pxt guide json`).

## 4. Nullability

- `T` means every row has a value, and an insert without one fails. `T | None` means the value can be
  missing: an optional cover image, a sample that has not arrived yet.
- Decide nullability before the table has rows; `pxt guide tables` says whether `pxt schema update`
  can change a column's nullability in place. A field that becomes "required from now on" on a table with
  old rows is `T | None`, plus validation on new inserts.
- A non-nullable UDF parameter skips the call for a null argument, so a nullable column feeding it
  yields null without an error. Annotate the parameter `T | None` when the UDF should see the null.

## 5. Stored, computed or queried

| The value | Kind |
|-----------|------|
| What the outside world tells you: inputs, uploads, human decisions | stored (an annotation) |
| What you derive from the row's own values | computed (an assignment) |
| What depends on the current time, on other rows or on another table | queried (`@pxt.query`) |

Overdue, age and "in the last 2 days" are queries too: a stored copy goes stale the moment the clock
moves. `pxtf.timestamp.now()` is evaluated when the query runs:

```python
@pxt.query
def overdue() -> pxt.Query:
    age = pxtf.timestamp.now().posix_timestamp() - Assignments.received_at.posix_timestamp()
    return Assignments.where((Assignments.status != 'done') & (age > Assignments.target_hours * 3600)).select(...)
```

A per-row value that depends on the clock can also be a computed column with `stored=False`, which is
evaluated whenever a query reads it: `past_due = pxt.Column(value=pxtf.timestamp.now() > due_at, stored=False)`.

## 6. References between tables

Store the other row's key, not its attributes: an assignment stores `station_code`, not the station's
name or capacity, which would go stale on the assignment when the station changes. Read the
attributes at query time:

```python
assignments = pxt.get_table('my_app/assignments')
stations = pxt.get_table('my_app/stations')
assignments.join(stations, on=assignments.station_code == stations.code).select(
    assignments.id, stations.name, stations.capacity
)
```

Pixeltable has no foreign keys, so nothing checks that `station_code` exists. Check it in the route
handler, and say in your report that only the handler enforces it.

## 7. History

- Pixeltable versions every table: `pxt history PATH`, `pxt revert PATH`, `t.history()`. A revert
  undoes the last N operations on that one table, for everyone.
- Undoing one actor's changes after other people have made theirs is impossible with versions, and so
  is an audit trail per row. Use an append-only events table instead, one row per decision with who
  and when. Derive the current state at query time, and mark a reversal with a column (`revoked_at`)
  instead of deleting the row.
- A list of past values inside the current row (`history: [...]`) is wrong: it cannot be queried,
  indexed or undone per actor.

## 8. Validation

There are no CHECK or foreign-key constraints. A computed column whose UDF raises rejects the insert
and stores nothing, so a validating UDF works as a constraint:

```python
@pxt.udf
def checked_priority(priority: str) -> str:
    if priority not in ('STAT', 'URGENT', 'ROUTINE'):
        raise ValueError(f'unknown priority {priority!r}')
    return priority


class Samples(TableModel, name='samples'):
    ...
    priority: pxt.String
    priority_ok = checked_priority(priority)
```

Checking a key in another table needs a lookup, which a UDF cannot do: check it in the route handler.

## 9. Loading data more than once

The primary key makes a repeated load fail on the first duplicate. Load only the rows with new keys:
`insert(rows, if_exists='ignore')` leaves existing rows and their computed columns alone. An
upsert of rows that did not change can still recompute their computed columns, paid model calls
included: `pxt guide tables` says what each write recomputes.

## 10. Creation time

A stored computed column records the time of the insert:

```python
class Samples(TableModel, name='samples'):
    ...
    created_at = pxtf.timestamp.now()
```

The column has no inputs, so updates never recompute it. An explicit `pxt recompute` of
`created_at` overwrites it with the time of the recompute.

## 11. Indexes

`pxt.BtreeIndex(col)` on columns used for lookups (a user id, a status, a foreign key);
`pxt.EmbeddingIndex` for similarity search. Both go in `__indexes__`.

## 12. Claims and other races

An update whose `where` includes the expected state is a compare-and-set; its `num_rows` reports
whether it won:

```python
status = assignments.update(
    {'status': 'claimed', 'claimed_by': tech},
    where=(assignments.id == assignment_id) & (assignments.status == 'queued'),
)
if status.num_rows == 0:
    raise HTTPException(409, 'already claimed')
```

Reading the row first and updating it afterwards is a race. If an update route cannot express the
condition (`pxt guide serving`), write a custom handler.

# Expressions

A model body runs once, when Python defines the class. A column name in it is a reference to the
column, not a value, and each assignment builds an expression that Pixeltable evaluates for every
row, now and on every future insert. Python code that runs on the spot sees the reference, not the
data. Write derived values as expressions; a UDF is for one step that has no expression form.

## Python that does not work on a column

Python evaluates these on the reference, not on each row's value. Some raise; others store the same
value in every row. `pxt schema check` reports a computed column that references no column.

| Wrong | Correct |
|-------|---------|
| An f-string, `str(product)`, `'%s' % product`, `str.format()` | `'Describe ' + product`, or `pxtf.string.format('Describe {}', product)` |
| `note is None`, `note is not None` | `note == None`, `note != None` |
| `and`, `or`, `not` | `&`, `\|`, `~` |
| `if ... else`, a lookup in a dict | A UDF for that one step ([Conditionals](#conditionals)) |
| `len()`, `min()`, `max()`, `for` over a column | The type's methods (`pxt functions --on <Type>`), or an iterator view for a loop |

## Finding what ships

Before writing a UDF, list what ships: `pxt functions --search crop` searches names and docstrings,
`pxt functions --on Video` lists the methods and properties of a Video column, and `pxt functions video`
lists a module. `pxt guide expressions` covers operators, casts, nulls and time.

## Conditionals

Pixeltable has no conditional or lookup expression; `pxtf.coalesce()` picks the first of its arguments
that is not null. For anything else, write the smallest UDF that does that one step, with nullable
parameters where the inputs can be null, and keep everything around it in expressions:

```python
@pxt.udf
def delay_band(delay: float | None) -> str:
    if delay is None:
        return 'unknown'
    return 'late' if delay > 5.0 else 'on time'


class Trips(TableModel, name='trips'):
    ...
    delay: pxt.Float | None
    band = delay_band(delay)
```

## When a UDF is the right tool

- Domain logic with no expression form: geometry, a regex parser, a scoring rule.
- One step: one row's values in, one value out. Five derived values are five columns, not one UDF that
  returns a dict.
- Never write a UDF for these:
  - arithmetic or formatting;
  - a loop over frames, chunks or pages, which is an iterator view;
  - loading a model that has a shipped wrapper (`pxtf.huggingface`, `pxtf.whisper`, ...);
  - reading another table: nothing recomputes the column when that table changes. Join at query time.
- Put UDFs in a module file (`app.py` or `udfs.py`), not in the script you run.
- Prefer the shipped media functions to a UDF that writes media files: `pxt guide udfs` says what
  Pixeltable does with a media file returned by a UDF.

## Trying an expression

Evaluate a candidate on existing rows before adding it as a column; nothing is stored:

```python
t = pxt.get_table('my_app/trips')
t.select(t.trip_id, band=delay_band(t.delay)).limit(5).collect()
```

Or bind the models and use the class: `import app; app.TableModel.bind_all('my_app')`, then
`app.Trips.select(...).collect()`. Limit the rows when the expression calls a paid model.

# Changing a project safely

The catalog contains the user's data: uploaded media, human decisions, and model outputs that took
time and money to compute. A catalog directory is not a build artifact, and dropping it to start over
is never the development loop.

## Ask first

Show the user what will happen and get a yes before any of these:

- `pxt drop`, `pxt drop-dir`, `pxt schema prune`, `pxt revert`, or `t.delete()` of rows you did not
  insert yourself in this session;
- any command with `--allow-destructive`;
- adding a computed column that calls a paid model to a table that has rows: it runs once per
  existing row. Say how many rows (`pxt count PATH`) and which model;
- `pxt recompute` of a column that calls a paid model, directly or through its dependents (recompute
  cascades unless given `--no-cascade`);
- resolving an UNSUPPORTED change by renaming or dropping a column that has data.

A command that `pxt` refuses prints a `next:` line with the command that finishes the job. Run it when it does what
the user asked; ask first when it drops data, stops or restarts what others use, or recomputes rows the user did not
mention. A refusal that only the user can lift, such as a plan limit, a payment or a full store, goes to the user:
do not retry it.

Get the plan without applying it: `pxt schema diff app.py TARGET` (or `pxt schema update ... -n`),
`pxt recompute ... -n`. `-f` skips the prompt for a plan with the user's approval, or for an additive
change. It is not a default to add to every command, and it does not belong in a README's
instructions.

## A development loop that destroys nothing

- Develop in a scratch catalog directory: `pxt schema update app.py my_app_dev`. The same application
  file can target several directories. Drop the scratch directory when you need a clean slate; never
  drop the user's.
- Write seed scripts so they can run twice: `insert(rows, if_exists='ignore')` inserts only the keys that
  are missing ([Loading data more than once](#9-loading-data-more-than-once)).
- Try a new expression with `select()` on existing rows before adding it as a column
  ([Trying an expression](#trying-an-expression)). Limit the rows when it calls a model.
- Do not put test rows into the user's tables. If you must, delete exactly those rows afterwards and
  say so.

## Changes that need a manual step

`pxt schema diff` classifies each change as additive, destructive or unsupported; `pxt guide tables` says
which changes fall in which class. These need a step from you:

- **A UDF's body changed.** `pxt schema diff` shows nothing, and stored values keep the old logic.
  Recompute the columns that call it; ask first if they, or their dependents, call a paid model.
- **A computed column's expression changed.** Recompute the existing rows if they should change. That
  calls the expression once per row, so ask first if it calls a paid model.
- **`pxt schema update` refuses a change.** Stop and give the user the options: a new column next to the
  old one, or a rename, which drops a stored column's values and recomputes a computed one.
- **A view's iterator changed.** Create a new view under a new name. The old view stays until the user
  agrees to drop it.
- **The table needs a primary key.** It cannot be added to an existing table: design it in from the
  start ([A primary key at creation](#2-a-primary-key-at-creation)).

## Report what changed

End every task with a list of your catalog changes:
- tables created, altered or dropped;
- rows inserted, updated or deleted, and by which command;
- columns recomputed, and the number of model calls.
