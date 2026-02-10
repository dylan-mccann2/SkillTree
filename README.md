# Skill Tree Builder

An AI-powered goal planning app that helps you set goals and breaks them down into actionable intermediate steps. Built with Nuxt, Supabase, and OpenAI.

## Features

- Create and manage skills/goals with descriptions
- AI-generated intermediate steps (powered by GPT-4o-mini) that break goals into 4-8 concrete actions
- Track progress on individual steps with completion checkboxes and a visual progress bar
- Mark skills as active, completed, or archived

## Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project with `skills` and `steps` tables
- An [OpenAI API key](https://platform.openai.com/api-keys)

## Installation

```bash
npm install
```

Create a `.env` file in the project root:

```
OPENAI_API_KEY=your_openai_api_key
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_KEY=your_supabase_service_role_key
```

## Development

Start the development server on `http://localhost:3000`:

```bash
npm run dev
```

## Production

Build for production:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

## Tech Stack

- **Framework:** [Nuxt](https://nuxt.com) (Vue 3)
- **Database:** [Supabase](https://supabase.com) (PostgreSQL)
- **AI:** [OpenAI](https://openai.com) (GPT-4o-mini)
- **Language:** TypeScript
