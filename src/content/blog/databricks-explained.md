---
title: 'How Databricks Works'
description: 'A deep dive on Databricks for data leaders: the lakehouse, Unity Catalog, compute and DBU pricing, Lakeflow pipelines, Databricks SQL, Genie and the AI features, how it compares with Snowflake, and the questions to answer before choosing it.'
pubDate: '2026-12-18'
draft: true
deepDive: true
terms: ['data-lakehouse', 'data-lake', 'data-warehouse', 'data-catalog', 'data-governance', 'data-lineage', 'semantic-layer', 'etl-vs-elt', 'model-context-protocol']
---

I'll be upfront about this one. My own hands-on time with Databricks is limited. Most of my work has
been on SQL Server, BigQuery, and Snowflake, and the demo on this site runs on Snowflake. But Databricks
comes up in almost every conversation I have about data platforms, and plenty of data leaders inherit
it or get asked whether the company should move to it. So I wrote the guide I wanted when I started
learning it: what the pieces are, how they fit together, what it costs, and what to ask before you
commit.

The short version is that Databricks is a data platform built around the lakehouse idea. Your data sits
as files in cloud storage in an open table format, and Databricks provides everything that works on top
of it:

1. A catalog (Unity Catalog) that tracks every table and controls who can see what.
2. Compute, ranging from Spark clusters you configure yourself to serverless SQL warehouses that start
   on demand.
3. Data engineering tools (Lakeflow) for getting data in, transforming it, and scheduling the work.
4. Databricks SQL and dashboards for analysts and BI tools.
5. AI features, from plain-English questions for business users to tools for building your own agents.

One thing to know before reading further is that Databricks renames products a lot. In the last year
or so, Delta Live Tables became Lakeflow Spark Declarative Pipelines, Workflows became Lakeflow Jobs, and the
business-user experience went from Databricks One to Genie to Genie One. I've used the current names
as of December 2026 and mentioned the old ones where it helps, because you'll still see them in older
docs and job postings.

## Where It Came From

Databricks was started in 2013 by the people who created Apache Spark at UC Berkeley. Spark is an
engine for processing large amounts of data by splitting the work across many machines, and for years
Databricks was mostly known as the best place to run it. That history still shows. The platform is
strongest at heavy data engineering, large-scale processing, and machine learning, and Python is just
as much at home as SQL.

Over time, Databricks built out the rest of a data platform around that engine: SQL warehouses for BI,
a catalog, ingestion tools, dashboards, and AI features. Today it competes directly with Snowflake,
Google BigQuery, and Microsoft Fabric for the same job, which is being the central place a company's
data lives and gets used.

## The Lakehouse

The idea Databricks is best known for is the [lakehouse](/glossary/data-lakehouse/). A
[data lake](/glossary/data-lake/) is cheap file storage that can hold anything, but on its own it has
no transactions, no schema enforcement, and no easy way to update a row. A
[data warehouse](/glossary/data-warehouse/) has all of that, but it traditionally kept your data in its
own format, inside its own storage. A lakehouse adds the warehouse features on top of lake storage by
using an open table format.

Databricks created Delta Lake, the most common of those formats. A Delta table is a folder of Parquet
files plus a transaction log that records every change. The log is what makes it behave like a database
table. You get transactions, updates and deletes, schema enforcement, and time travel, which lets you
query a table as it looked at an earlier point. Databricks also supports Apache Iceberg, the other major
open format, so tables can be read by other engines like Snowflake, Trino, or Spark outside of
Databricks.

The practical upside is that your data isn't locked into one vendor's storage. The files sit in your
own cloud account (or in storage Databricks manages for you, if you choose that), in a format other
tools can read. The tradeoff is that you're responsible for more of the setup, like the storage
accounts, networking, and permissions underneath it, than you would be with a fully managed warehouse.

## Accounts, Workspaces, and Where Things Run

Databricks runs on AWS, Azure, and Google Cloud. On Azure it's a first-party service, so it's billed
through your Azure subscription like any other Azure product, which matters to a lot of finance teams.

There are two levels to the setup. An account is the top level, where admins manage users, billing,
and the catalog. Inside the account you create workspaces, which are the environments people actually
log into to write notebooks, run queries, and build dashboards. Most companies have a few workspaces,
often split by environment (development, test, production) or by business unit.

It also helps to know where the work runs. Databricks manages the web app, the job scheduler, and the
other services from its own cloud account (the control plane). The computers that actually process
your data (the compute plane) run in one of two places. Classic compute runs in your own cloud
account, so you see the virtual machines on your cloud bill and control the networking around them.
Serverless compute runs in Databricks' account, starts in seconds, and is billed entirely through
Databricks. Databricks has been pushing customers toward serverless for most workloads, and it's the
simpler choice unless you have a networking or compliance reason to keep compute in your own account.

## Unity Catalog

Unity Catalog is the governance layer, and it's the piece I'd spend the most time understanding before
anything else. It's a [data catalog](/glossary/data-catalog/) and access control system in one, and it
covers every workspace in the account.

Everything is organized in three levels: catalog, schema, and table. A table's full name looks like
`sales.finance.daily_revenue`. Many companies use catalogs for environments (`dev`, `prod`) or business
units, and schemas for subject areas. Permissions are granted with SQL, like
`GRANT SELECT ON SCHEMA prod.finance TO analysts`, and they apply wherever the data is used, whether
that's a notebook, a SQL warehouse, a dashboard, or an AI tool.

Beyond basic permissions, Unity Catalog handles a few things that used to need separate tools:

- [Data lineage](/glossary/data-lineage/), captured automatically down to the column level, so you can
  see which tables and dashboards depend on a column before you change it.
- Row filters and column masks, so a regional manager only sees their region's rows, or a Social
  Security number shows as masked for most users. Newer attribute-based policies let you tag columns
  (for example, as PII) and apply one rule to everything with that tag.
- Audit logs and system tables that record who queried what, and what everything cost.
- Metric views, which let you define a measure like net revenue once, in the catalog, so dashboards,
  SQL, and AI tools all calculate it the same way.

That last one is worth calling out. I've written before about how [AI makes the data definitions the
hard part](/#democracy-head), and metric views are Databricks' version of a [semantic layer](/glossary/semantic-layer/).
If you're on Databricks and planning to let AI answer business questions, this is where the definitions
should live.

Two more terms come up constantly. Managed tables are tables where Unity Catalog controls the files and
handles maintenance like compaction for you. External tables point at files you manage yourself, which
is common when other systems also write to that storage. Databricks recommends managed tables unless you
have a reason not to.

## Compute

Compute is where most of the confusion (and most of the cost) comes from, because there are several
kinds and each one is billed differently.

All-purpose clusters are for interactive work, like a data engineer or data scientist working in a
notebook. You pick the machine sizes, the number of workers, and the runtime version, and the cluster
runs until it's shut off or hits its auto-termination timeout.

Jobs compute is created for a scheduled job and shut down when the job finishes. It costs noticeably
less per unit than all-purpose compute, so production pipelines should always run on jobs compute, not
on a cluster someone left running.

SQL warehouses are built for SQL queries and BI tools. They come in classic, pro, and serverless types,
and in t-shirt sizes from 2X-Small up. They use Photon, Databricks' faster query engine, and they're
what Power BI, Tableau, and dashboards connect to. Serverless SQL warehouses start in seconds and shut
down when they're idle, and Databricks recommends them for most SQL work.

Serverless compute for notebooks, jobs, and pipelines works the same way for Python and Spark work.
There's no cluster to configure, and you pay only while it's running.

If I were starting fresh, I'd default to serverless everywhere and only set up classic compute for a
specific reason, like a library that needs a custom setup, GPU work, or a rule that compute has to stay
in your own network.

## Getting Data In and Transforming It

Databricks groups its data engineering tools under the name Lakeflow, which has three parts.

Lakeflow Connect is the ingestion tool. It has managed connectors for common sources like Salesforce,
Workday, SQL Server, and other databases and SaaS apps, and it loads them into Delta tables without you
writing the extraction code. For files landing in cloud storage, Auto Loader picks up new files as they
arrive and only processes what's new. Plenty of teams still use outside tools like Fivetran for
ingestion, and those work fine with Databricks too.

Lakeflow Spark Declarative Pipelines (formerly Delta Live Tables, and often just called pipelines) is for
transformations. You declare the
tables you want and the SQL or Python that defines each one, and Databricks works out the order, runs
them, retries failures, and tracks data quality rules (called expectations) on each table. It handles
both batch and streaming data with the same code.

Lakeflow Jobs (formerly Workflows) is the scheduler. A job is a set of tasks, like a notebook, a
pipeline, a SQL query, or a dbt project, with dependencies, schedules, retries, and alerts. For most
teams it can replace a separate orchestrator like Airflow.

You'll also hear about the medallion architecture, which is Databricks' name for organizing tables in
layers. Bronze tables hold raw data as it arrived, silver tables hold cleaned and conformed data, and
gold tables hold the business-ready models that reports and AI read from. It's the same idea as the raw,
staging, and marts layers in a dbt project (which is how my demo is organized), just with different
names.

If your team already uses dbt, it runs well on Databricks, either as a task in Lakeflow Jobs or from dbt
Cloud. For deploying code between environments, Databricks has asset bundles, which keep jobs,
pipelines, and settings as files in source control so they can go through code review and a CI/CD
pipeline instead of being clicked together in the UI.

## Databricks SQL and BI

Databricks SQL is the part of the platform aimed at analysts. It includes the SQL warehouses described
above, a SQL editor, saved queries, and alerts. It also includes AI/BI dashboards, which are built-in
dashboards that read directly from Unity Catalog tables and follow the same permissions.

Most companies still point their main BI tool at Databricks rather than replacing it. Power BI,
Tableau, Looker, and the other common tools all connect to SQL warehouses. The thing to watch is that
every dashboard refresh and every user clicking a filter runs a query on a warehouse, which is billed by
the hour while it's running. A busy dashboard with a short refresh interval can keep a warehouse awake
all day.

## The AI Features

This is where Databricks has been moving fastest, and where the names change most often, so I'd treat
the details here as a snapshot.

For business users, Genie One is a simplified view of Databricks where people can ask questions in
plain English, browse dashboards, and use apps, without seeing notebooks or clusters. Genie Agents
(formerly Genie spaces) are the curated version. A data team picks a set of tables, adds instructions,
example questions, and trusted SQL, and Genie answers questions only within that scope. It's the same
pattern I described in my post on [MCP servers](/blog/mcp-servers-for-data-teams/). The AI gets far
more accurate when you give it good definitions and a focused set of tables than when you point it at
everything.

For data teams, there's a built-in coding assistant in notebooks and the SQL editor, Agent Bricks for
building agents (like a knowledge assistant over your documents) without much code, and Mosaic AI for
serving models, including outside models like Claude, behind one governed endpoint. MLflow, which
Databricks created, tracks experiments and models and has grown to cover evaluating AI agents.

Databricks also runs its own [MCP](/glossary/model-context-protocol/) servers, which let outside AI
tools like Claude query Databricks under each user's own Unity Catalog permissions. The Genie One MCP
server is generally available and is the one Databricks recommends for analytics, while others (for
running SQL directly, searching documents, and calling Unity Catalog functions) are still in preview as
I write this. If you've read my earlier posts, this is the governed, read-only access I keep
recommending, built into the platform instead of something you build yourself.

Two other pieces round it out. Databricks Apps hosts small web apps (Streamlit, Dash, and similar) next
to your data, signed in with the same accounts. Lakebase is a serverless Postgres database inside
Databricks, meant for applications and agents that need fast reads and writes alongside the analytics
data.

## What It Costs

Databricks pricing has two parts, and the second one surprises people.

The first part is DBUs (Databricks Units). Every kind of compute uses DBUs per hour while it's running,
and each kind has its own price per DBU. Jobs compute is the cheapest, all-purpose compute costs more,
SQL warehouses are in between, and serverless costs the most per DBU because it includes the machines.
List prices run from roughly 15 cents to about a dollar per DBU depending on the type, the cloud, the
region, and your pricing tier, and most larger customers pre-purchase a commitment for a discount.

The second part is your cloud bill. For classic compute, the virtual machines, disks, and networking
show up on your AWS, Azure, or Google bill, separate from the DBUs. Storage is also on your cloud bill,
since the data sits in your storage account. Serverless rolls the machines into the DBU price, which
makes it more expensive per DBU but easier to understand, and often cheaper overall because nothing sits
idle.

The most common ways I've seen recommended to keep the bill under control:

- Set auto-termination on every all-purpose cluster, so an idle cluster shuts down after something like
  30 minutes instead of running all weekend.
- Use cluster policies to limit the machine sizes, the number of workers, and who can create clusters.
- Run production work on jobs compute or serverless, never on all-purpose clusters.
- Tag compute by team or project (serverless usage policies do this for serverless work), so every cost
  can be traced to an owner.
- Set budgets with alerts in the account console, and query `system.billing.usage` to see spend by
  workspace, user, job, and tag.
- Watch SQL warehouse auto-stop settings and BI refresh schedules, since a dashboard that refreshes every
  few minutes can keep a warehouse running all day.

Because the bill has more moving parts, it's worth deciding early who owns cost reporting. A short
weekly report from the billing system tables, sent to the people who run the workloads, goes a long way.

## Databricks or Snowflake

This is the comparison most data leaders end up making, and both platforms have spent the last few
years adding what the other was known for. Databricks added SQL warehouses and BI features, and
Snowflake added Python, Iceberg tables, and AI features. They overlap more than they differ now, but
their roots still show.

| | Databricks | Snowflake |
| --- | --- | --- |
| Started as | A place to run Spark for data engineering and machine learning | A cloud SQL data warehouse |
| Storage | Open formats (Delta Lake, Iceberg) in your own cloud storage or managed storage | Its own managed storage, with Iceberg tables as an option |
| Main languages | Python and SQL equally, plus Scala and R | SQL first, with Python through Snowpark |
| Compute | Clusters, jobs compute, SQL warehouses, and serverless | Virtual warehouses, mostly sized and managed for you |
| Pricing | DBUs plus your cloud bill (except serverless) | Credits for compute plus storage, all on one bill |
| Governance | Unity Catalog | Horizon |
| AI for business users | Genie One and Genie Agents | Snowflake Intelligence and Cortex Analyst |
| Setup effort | More to configure, more control | Less to configure, less control |

In general, Databricks tends to fit when a company has heavy data engineering, streaming, or machine
learning work, a team comfortable in Python, and a strong preference for keeping data in open formats in
its own cloud account. Snowflake tends to fit when the main job is SQL analytics and BI, the team is
SQL-first, and the company wants a platform that mostly runs itself with simpler billing. Plenty of
companies run both, and with open table formats, that's more workable than it used to be.

I don't think either one is the wrong answer for most companies. The bigger risk is choosing one for a
reason that doesn't hold up, like a single impressive demo, and then finding out the team doesn't have
the skills to run it well.

## Questions to Answer Before Choosing It

If you're deciding whether Databricks fits, or you've just inherited it, these are the questions I'd
work through:

1. What are the main workloads? If it's mostly SQL reporting, Databricks can do it, but make sure you
   need what it's best at, like Python, streaming, or machine learning.
2. Does the team know Python and Spark, or is it mostly SQL? Serverless and Databricks SQL lower the bar,
   but Databricks still rewards engineering skills.
3. Which cloud are you on, and does compute need to stay in your own network? That decides classic
   versus serverless and how much networking setup you need.
4. How will Unity Catalog be organized? Settle the catalog and schema layout, the environments, and who
   owns which permissions before the first table is built, because it's painful to change later.
5. Where will the business definitions live? Metric views, dbt, or a BI tool's semantic model can all
   work, but pick one place so AI and dashboards agree.
6. Who owns the bill? Decide on tagging, budgets, cluster policies, and a regular cost report up front.
7. How will code be deployed? Notebooks edited in production are easy at first and hard to maintain.
   Plan for source control and asset bundles from the start.
8. How will business users get to the data? BI tools, Genie, MCP access for AI tools, or some mix, and
   with what guardrails.

## Learning It

The good news if you want to learn Databricks yourself is that there's a free way to do it. Databricks
Free Edition gives you a workspace with serverless compute, Unity Catalog, SQL warehouses, and most of
the AI features, with usage limits, and no credit card required. Databricks Academy also has free
self-paced courses, and the documentation is thorough, if a little hard to keep up with given how often
things get renamed.

If you've run Databricks in production and think I've gotten something wrong here, or left out
something a new team should know, I'd like to hear about it on
[LinkedIn](https://www.linkedin.com/in/daniel-foster-04536a75) or by email at
[danfoster@louisvilledataguy.com](mailto:danfoster@louisvilledataguy.com).
