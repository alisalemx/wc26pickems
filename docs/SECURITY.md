# WC26 Pick'ems security

This says what needs protecting and how. The risks are kept privately. Ask Ali before a choice that depends on one.

Name where a password or key is kept, and never write its value here.

## What needs protecting

| What | Who can see or change it | What happens if it gets out or breaks |
|---|---|---|
| Who the players are | Visitors see made-up handles only. Emails stay in Supabase Auth. | Friends who joined a private league could be identified |
| Picks and results | Anyone can read results, and picks once a match has kicked off. Only an admin changes a result. | The final standings would be wrong |
| The Supabase service role key | Kept in `.env` on Ali's Mac, for the seed scripts | It skips every access rule, so someone could change or delete everything |
| The Cloudflare API token | GitHub Actions secrets, for the deploy | Someone could replace the live site |

The Supabase URL and anon key are public by design. The database's access rules do the protecting.

## Protections

- **Access rules in the database** decide who reads and writes what, so changing the app in a browser gets nobody further. See "Anti-cheat via Row Level Security" in [ARCHITECTURE.md](ARCHITECTURE.md).
- **Visitors read only.** They have no write access, and from `profiles` they can read just the id and handle.
- **No new accounts.** The database refuses them. See "Auth & identity" in [ARCHITECTURE.md](ARCHITECTURE.md).
- **Security headers** in `public/_headers` limit what the pages can load and connect to.
- **No server key on Cloudflare.** The hourly keep-alive uses the public anon key.

## Ask Ali first

- Giving visitors or players access to anything they can't read or change today.
- Collecting any new kind of data about people.
- Running a seed script or changing the live database.
- Putting the service role key anywhere new.
