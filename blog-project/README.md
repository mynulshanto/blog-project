# Blog Project

A blogging platform: users register/login, write posts, react (like/love/clap),
comment, and get an AI-generated summary of each post automatically.

Stack: HTML/CSS/vanilla JS on the frontend, Node.js + Express + MongoDB (Mongoose) on the backend.

## Folder structure

```
blog-project/
├── server.js              entry point - wires everything together
├── config/db.js           MongoDB connection
├── models/                Mongoose schemas: User, Blog, Comment, Reaction
├── controllers/            business logic for each route
├── routes/                 route definitions -> controllers
├── middleware/             auth (JWT), file upload, error handling
├── services/aiSummary.js   calls the OpenAI API to summarize posts
├── public/                 css, client-side js, images (served statically)
├── views/                  static HTML pages
└── uploads/                user-uploaded cover images / avatars
```

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy the env file and fill in real values:
   ```bash
   cp .env.example .env
   ```
   - `MONGO_URI`: your local MongoDB or a MongoDB Atlas connection string
   - `JWT_SECRET`: any long random string
   - `OPENAI_API_KEY`: your OpenAI API key (platform.openai.com), used to generate AI summaries

3. Make sure MongoDB is running (locally: `mongod`, or use Atlas and paste its URI into `MONGO_URI`).

4. Start the server:
   ```bash
   npm run dev    # with nodemon, auto-restarts on changes
   # or
   npm start
   ```

5. Open http://localhost:5000

## How the pieces fit together

- **Auth**: `POST /api/auth/register` and `/login` issue a JWT stored in an httpOnly cookie.
  `middleware/auth.js` reads that cookie and protects routes that require login.
- **Posts**: `models/Blog.js` stores title/content/slug/tags plus a cached `aiSummary`
  field and reaction counters. `controllers/blogController.js` handles create/read/update/delete.
- **AI summary**: `services/aiSummary.js` calls the OpenAI Chat Completions API. It's triggered
  automatically right after a post is created, and can be re-triggered via
  `POST /api/blogs/:id/summary`. The key never reaches the browser.
- **Reactions**: `models/Reaction.js` stores one document per (blog, user, type), so
  toggling a reaction is a simple create/delete rather than editing an array on the post.
- **Comments**: stored in their own collection (`models/Comment.js`), linked to a blog by id.
- **Frontend**: plain HTML pages in `views/`, each with a matching script in `public/js/`
  that calls the JSON API with `fetch()` and updates the DOM. No build step needed.
  Pages: `/` (list + single post), `/login`, `/register`, `/create`, `/edit?slug=...`
  (author only), `/profile`.
- **Post detail page UI**: uses a two-column layout - the post content on the left, and
  a sticky sidebar on the right containing the AI summary (hidden by default, revealed
  via "Show AI summary" / collapsed via "Hide AI summary") and, for the post's author,
  Edit/Delete buttons plus a Generate/Regenerate summary control. On narrow screens the
  sidebar stacks below the content instead of beside it.

## API summary

| Method | Route                          | Auth | Purpose                        |
|--------|---------------------------------|------|---------------------------------|
| POST   | /api/auth/register              | -    | create account                  |
| POST   | /api/auth/login                 | -    | log in                          |
| POST   | /api/auth/logout                | -    | log out                         |
| GET    | /api/auth/me                    | yes  | current user info               |
| GET    | /api/blogs                      | -    | list posts (paginated)          |
| GET    | /api/blogs/:slug                | -    | single post                     |
| POST   | /api/blogs                      | yes  | create post (auto AI summary)   |
| PUT    | /api/blogs/:id                  | yes  | edit post (owner only)          |
| DELETE | /api/blogs/:id                  | yes  | delete post (owner only)        |
| POST   | /api/blogs/:id/summary          | yes  | regenerate AI summary           |
| GET    | /api/blogs/:blogId/comments     | -    | list comments                   |
| POST   | /api/blogs/:blogId/comments     | yes  | add comment                     |
| DELETE | /api/comments/:id               | yes  | delete own comment              |
| POST   | /api/blogs/:blogId/react        | yes  | toggle like/love/clap           |
| GET    | /api/blogs/:blogId/reactions/me | yes  | which reactions you've made     |
| POST   | /api/upload                     | yes  | upload a cover image/avatar     |

## Next steps you might want to add

- Pagination controls on the homepage (API already supports `?page=&limit=`)
- Edit-post page (backend route already exists: `PUT /api/blogs/:id`)
- Email verification / password reset
- Rate limiting on auth routes (`express-rate-limit`)
