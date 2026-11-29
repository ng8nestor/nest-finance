# Engineering notes

The long-form reasoning behind the code. These notes were moved here verbatim from in-code comments (issue #13), so the source keeps short "why" comments and this file keeps the full explanations. A comment that ends in `See docs/NOTES.md#nNNN` links to its entry below.

Notes describe the code as it was when they were moved. If the code has changed since, the code is right.

## Contents

- [`src/App.jsx`](#src-app-jsx)
- [`src/index.css`](#src-index-css)
- [`src/main.jsx`](#src-main-jsx)
- [`src/context/AuthContext.jsx`](#src-context-authcontext-jsx)
- [`src/context/authContext.js`](#src-context-authcontext-js)
- [`src/styles/controls.css`](#src-styles-controls-css)
- [`src/styles/tokens.css`](#src-styles-tokens-css)
- [`src/components/CardForm.jsx`](#src-components-cardform-jsx)
- [`src/components/CardItem.jsx`](#src-components-carditem-jsx)
- [`src/components/CardList.jsx`](#src-components-cardlist-jsx)
- [`src/components/Cards.css`](#src-components-cards-css)
- [`src/components/DebtCommandCenter.css`](#src-components-debtcommandcenter-css)
- [`src/components/DebtCommandCenter.jsx`](#src-components-debtcommandcenter-jsx)
- [`src/components/PayoffSimulator.css`](#src-components-payoffsimulator-css)
- [`src/components/PayoffSimulator.jsx`](#src-components-payoffsimulator-jsx)
- [`src/components/PayoffStrategy.css`](#src-components-payoffstrategy-css)
- [`src/components/PayoffStrategy.jsx`](#src-components-payoffstrategy-jsx)
- [`src/components/ProtectedRoute.jsx`](#src-components-protectedroute-jsx)
- [`src/components/SiteHeader.css`](#src-components-siteheader-css)
- [`src/components/SiteHeader.jsx`](#src-components-siteheader-jsx)
- [`src/hooks/useAuth.js`](#src-hooks-useauth-js)
- [`src/hooks/useCards.js`](#src-hooks-usecards-js)
- [`src/hooks/useCountUp.js`](#src-hooks-usecountup-js)
- [`src/hooks/useDemoCards.js`](#src-hooks-usedemocards-js)
- [`src/hooks/usePayoffStrategy.js`](#src-hooks-usepayoffstrategy-js)
- [`src/lib/authErrors.js`](#src-lib-autherrors-js)
- [`src/lib/cardErrors.js`](#src-lib-carderrors-js)
- [`src/lib/cardRow.js`](#src-lib-cardrow-js)
- [`src/lib/cards.js`](#src-lib-cards-js)
- [`src/lib/demo.js`](#src-lib-demo-js)
- [`src/lib/finance.js`](#src-lib-finance-js)
- [`src/lib/format.js`](#src-lib-format-js)
- [`src/lib/payoff.js`](#src-lib-payoff-js)
- [`src/lib/site.js`](#src-lib-site-js)
- [`src/lib/supabase.js`](#src-lib-supabase-js)
- [`src/pages/Auth.css`](#src-pages-auth-css)
- [`src/pages/Dashboard.css`](#src-pages-dashboard-css)
- [`src/pages/Dashboard.jsx`](#src-pages-dashboard-jsx)
- [`src/pages/Landing.css`](#src-pages-landing-css)
- [`src/pages/Landing.jsx`](#src-pages-landing-jsx)
- [`src/pages/Login.jsx`](#src-pages-login-jsx)
- [`src/pages/NotFound.css`](#src-pages-notfound-css)
- [`src/pages/NotFound.jsx`](#src-pages-notfound-jsx)
- [`src/pages/Signup.jsx`](#src-pages-signup-jsx)

<a id="src-app-jsx"></a>

## `src/App.jsx`

<a id="n001"></a>

### n001 · file overview

```text
Why the project needs vercel.json

These routes exist only in JavaScript, in the browser, after main.jsx has run.
The server hosting this app knows nothing about them — the build output is
just index.html plus some JS and CSS files. There is no /about.html on disk.

In-app navigation works because <Link> never asks the server for anything: it
rewrites the URL locally and Routes re-renders. But a hard refresh (or pasting
a URL, or a bookmark) sends a real GET /some/route to the static host. The
host looks for a file at that path, finds nothing, and returns its own 404 —
our JS never loads, so the router never gets a chance to handle it.

vercel.json fixes that by rewriting every request to /index.html, so any URL
serves the same app shell, main.jsx runs, and the router resolves the path on
the client. Unmatched paths then land on the "*" route below — a real 404 page
rendered by us instead of by the host. The rewrite doesn't shadow real files:
existing static assets are served first, so the JS and CSS bundles still load.

(The explanation lives here rather than in vercel.json itself because Vercel
parses that file as strict JSON — comments and unknown keys fail the build.)
```

<a id="n002"></a>

### n002 · `App`

```text
Step 3 of 4: App is the router shell. It renders no UI of its own — its whole
job is to look at the current URL and decide which page component to show.

The three pieces:

  BrowserRouter  Watches the address bar (via the browser History API) and
                 makes the current URL available to everything inside it.
  Routes         Looks at all the <Route> children and picks the ONE best
                 match for the current URL. Only that one renders.
  Route          A single mapping: this path -> this component.

"*" is the catch-all. Routes prefers the most specific match, so "/" wins on
the home page and "*" only takes over when nothing else matched — that makes
it the 404. Add new routes above it; order in the file doesn't matter, but
keeping "*" last matches how people read it.
AuthProvider sits inside BrowserRouter, not outside it. The provider itself
needs no router, but keeping the router as the outermost wrapper means
anything the auth layer grows later — redirecting after a token expires, say
— can reach the navigation hooks. Nesting it the other way would put the
provider above the router and cut it off from them.

It wraps Routes rather than being placed on individual pages so that exactly
one provider exists for the app's lifetime. A provider per route would be
destroyed and rebuilt on every navigation, which means unsubscribing and
resubscribing to auth changes — and a fresh `loading: true` each time, so
every page transition would start by not knowing who is signed in.
```

<a id="n003"></a>

### n003 · `<div>`

```text
The app shell: a single column holding the header and, beneath it,
whichever page the router resolved to. It is what owns the viewport
height now — see the note on .app in index.css for why that moved off
the individual pages the moment a header appeared above them.
```

<a id="n004"></a>

### n004 · `<SiteHeader>`

```text
Outside Routes, so it is one element that persists across every
navigation rather than four copies that each mount and unmount
with the page under them. It reads the current path itself to stay
off the landing page — see the note in the component.
```

<a id="n005"></a>

### n005 · `<Route>`

```text
The gate goes here, in the route table, rather than inside
Dashboard itself. It keeps the rule visible in the one place
someone looks to find out what the app's URLs do, and it means
Dashboard never renders at all for a signed-out visitor — not
even for the frame before a check inside it could redirect.
```

<a id="src-index-css"></a>

## `src/index.css`

<a id="n006"></a>

### n006 · `element makes it wider than the width yo`

```text
nest — global reset
Deliberately small. This file's only job is to neutralise the browser's
default stylesheet and set the app's baseline from the tokens defined in
styles/tokens.css. Anything specific to a screen belongs in that page's own
CSS file, not here.

Every value below is a token. If a raw number shows up in this file, it
means a token is missing.
```

<a id="n007"></a>

### n007 · `:root`

```text
border-box everywhere: with the default content-box, adding padding to an
element makes it wider than the width you gave it, which turns every layout
into arithmetic. Inheriting from :root lets a component opt out for a
subtree if it ever needs to.
```

<a id="n008"></a>

### n008 · `:focus-visible`

```text
One visible focus ring for the whole app, on keyboard focus only — :focus
alone would draw the ring on mouse clicks too, which is why so many sites
remove it entirely and break keyboard navigation in the process.

The border-radius is a floor, not an override. An outline follows the border
radius of the box it surrounds, so a focusable element with no radius of its
own — a bare link, the wordmark in the header — would otherwise get a hard
rectangular ring in a UI where nothing else has a square corner. This gives
those the small radius as a default.

It cannot deform a control that has a radius already, which is the failure
mode this shape of rule usually has. :focus-visible and a component's own
class selector carry identical specificity, and both controls.css and every
component stylesheet are imported after this file, so the later rule wins: a
pill focused by keyboard keeps its --radius-full. Worth stating because it is
decided by source order rather than by anything visible in this rule, and
moving this file's import below the others would silently start squaring off
every pill in the app on tab.

The ring itself is a token — see the note in tokens.css on why, and on the
two controls that have to forward it to something other than the element
holding focus.
```

<a id="n009"></a>

### n009 · `.app`

```text
The app shell
One column: the persistent header, then whatever page the router resolved to.

The pages used to each claim min-height: 100svh, which was right when a page
was the whole document and wrong the moment a header sat above one — the two
together would come to a full viewport plus the header's height, so every
screen in the app would scroll by exactly that much with nothing at the
bottom to scroll to. The height claim moves here, to the thing that is
actually the viewport, and the pages take what is left with flex: 1.
```

<a id="src-main-jsx"></a>

## `src/main.jsx`

<a id="n010"></a>

### n010 · `import "./styles/tokens.css";`

```text
Order matters, and it is the cascade's order, not an alphabetical one.

  tokens.css    first, because everything below reads the custom properties
                it defines and a var() cannot resolve against a declaration
                that has not been parsed yet.
  index.css     the reset and the app shell.
  controls.css  the shared .button and .input primitives. After the reset so
                it can build on it, and before any component stylesheet so a
                component can still override one of its values by naming it —
                the two selectors carry the same specificity, so the later
                one wins and "later" is decided right here.
```

<a id="n011"></a>

### n011 · `createRoot(document.getElementById("root`

```text
Step 2 of 4: this file is the entry point — the bridge from plain HTML to React.

How we got here: the browser loads index.html, which contains an empty
<div id="root"></div> and one <script type="module" src="/src/main.jsx">.
Loading that script runs the code below.

createRoot() hands React that empty div and .render() fills it with <App />.
From this point on, everything on the page is drawn by React — index.html is
never touched again, which is exactly what makes this a single-page app.

StrictMode is a development-only helper. It renders components twice on purpose
to surface bugs from impure render logic. It disappears in production builds.

Next stop: App.jsx, which decides what to show based on the URL.
```

<a id="src-context-authcontext-jsx"></a>

## `src/context/AuthContext.jsx`

<a id="n012"></a>

### n012 · `AuthProvider`

```text
The single source of truth for "who is signed in".

What a session is

When someone signs in, Supabase's auth server checks the password and hands
back a *session*. A session is a plain object holding four things: an access
token, a refresh token, an expiry timestamp, and a copy of the user record
(id, email, when they signed up).

The access token is a JWT — a short string, signed by the auth server, that
says in effect "the bearer of this is user 4f3a…, and this claim is good
until 14:52". Because it is signed, any server can verify it without looking
anything up in a database; because it is short-lived (an hour by default), a
stolen one stops working quickly. The refresh token is the long-lived half:
it can be traded for a fresh access token, and the Supabase client does that
on a timer in the background, before the current one expires, without
anything in this file being involved.

Note what a session is *not*: there is no `isLoggedIn` boolean anywhere in
this app, and no server we poll to ask. "Signed in" means exactly one thing —
do we currently hold a session? That single question is what this file
answers for every other component.

Where the session is stored

In localStorage, written by the Supabase client itself, under a key derived
from the project reference (roughly "sb-<project-ref>-auth-token"). We never
touch that key: the client owns reading it, writing it, and keeping it fresh.
Reaching into it by hand would mean two pieces of code maintaining the same
value, which is how the two drift apart.

localStorage is the important detail, because of what it survives. It is
scoped to the origin, and it persists across tab closes, browser restarts,
and reboots — it has no expiry of its own. That is why staying signed in is
the default behaviour here rather than a "remember me" feature: the tokens
simply outlive the page that created them. (The flip side: it is readable by
any JavaScript running on this origin, which is the reason the access token
is deliberately short-lived and privileges live in row-level security on the
server rather than in the token.)

How the app knows you are signed in after a page refresh

A refresh destroys everything React is holding. This provider is constructed
from scratch, its useState below starts at null again, and no variable in
memory survives. What survives is the localStorage entry.

So on mount the client reads that entry back, checks the expiry, silently
trades the refresh token for a new access token if it has aged out, and hands
us the restored session. That restore is asynchronous — it may involve a
network round trip — and that asynchrony is the entire reason `loading`
exists below.

For the first moments of every page load the app genuinely does not yet know
whether anyone is signed in. "Don't know yet" has to be a state distinct from
"nobody is signed in", because the two look identical (session === null) and
call for opposite behaviour: one means wait, the other means redirect to the
login page. Collapsing them is the classic bug that throws signed-in users
out on every refresh. ProtectedRoute.jsx is where that distinction is spent.
```

<a id="n013"></a>

### n013 · `const [loading, setLoading] = useState(t`

```text
Starts true: on the very first render we have asked the client for the
stored session but have not heard back. Set to false once, by whichever of
the two paths below reports first, and never set back to true — after the
initial restore, auth changes arrive instantly from memory and there is
nothing left to wait for.
```

<a id="n014"></a>

### n014 · `cancelled`

```text
React's StrictMode mounts, unmounts, and remounts every component in
development, specifically to prove that effects clean up after
themselves. This effect therefore runs twice locally. `cancelled` stops
the first run's in-flight getSession() from resolving into setState after
its subscription has already been torn down.
```

<a id="n015"></a>

### n015 · `supabase.auth`

```text
--- Path 1: restore -------------------------------------------------
Read back whatever session localStorage is holding, refreshing the token
first if it has expired. Resolving with { session: null } is a normal
answer — it means nobody is signed in — not an error condition.
```

<a id="n016"></a>

### n016 · `if (cancelled) return;`

```text
A rejected restore (storage blocked, a thrown network error) must
still end the loading state. Otherwise ProtectedRoute renders null
forever and the dashboard is a blank page with no way out; treating
it as signed out sends the person to /login, where they can recover.
```

<a id="n017"></a>

### n017 · `const {`

```text
--- Path 2: listen --------------------------------------------------
Every subsequent change in auth state arrives through this callback:
signing in, signing out, a background token refresh replacing the access
token, and — because the client watches the storage key — a sign-out
performed in another tab of the same browser. We take whatever session it
gives us; null means signed out.

The callback stays deliberately synchronous. The Supabase client invokes
these listeners while holding an internal lock, so awaiting another
supabase.auth.* call in here can deadlock. Store the session, nothing
more.
```

<a id="n018"></a>

### n018 · `return () => {`

```text
--- Cleanup ---------------------------------------------------------
Without unsubscribe(), the client holds a reference to that callback
forever. Two things then go wrong: it keeps firing after this component
is gone, writing to state that no longer exists, and every remount adds
another listener on top of the last, so a few navigations leave a stack
of stale listeners all reacting to the same event.
```

<a id="n019"></a>

### n019 · `return { error: null, needsConfirmation:`

```text
With email confirmation enabled (the default for a new project), a
successful sign-up creates the user but returns *no session*: the
account exists and cannot be used until the emailed link is clicked.
The caller has to say so rather than sending them to a dashboard they
would immediately be bounced out of.

This is also what a sign-up for an already-registered address looks
like. Supabase answers identically on purpose — telling the browser
"that email is taken" would let anyone test which addresses have
accounts here — so "check your inbox" is both the honest and the
correct thing to show.
```

<a id="n020"></a>

### n020 · `user: session?.user ?? null,`

```text
The user record lives inside the session, so it is derived rather than
stored — one fewer piece of state that could fall out of step. Exposed
separately because components almost always want `user.email`, not the
tokens wrapped around it.
```

<a id="src-context-authcontext-js"></a>

## `src/context/authContext.js`

<a id="n021"></a>

### n021 · `AuthContext`

```text
The context object itself, and nothing else.

It sits apart from AuthContext.jsx — which holds the provider — because of
Fast Refresh. React Refresh can only hot-swap a module whose every export is
a component; a module exporting both <AuthProvider> and this object falls
back to a full page reload on each edit, and reloading the auth provider
tears down its subscription and re-reads the session from localStorage, so
whatever you were testing resets under you. Three small modules keep the
whole auth layer hot-updatable:

  authContext.js       this object          (no components, no hooks)
  AuthContext.jsx      <AuthProvider>       (component only)
  ../hooks/useAuth.js  useAuth()            (the way components read it)

The filename casing is the repo's existing rule rather than a near-miss on
AuthContext.jsx: PascalCase files export a component, camelCase ones do not —
the same distinction that separates Landing.jsx from site.js.

null as the default value, rather than an empty object, so useAuth() can tell
"no provider above me in the tree" apart from "a provider that happens to
have no session". Only useAuth() should read this; components go through the
hook, which carries the provider check.
```

<a id="src-styles-controls-css"></a>

## `src/styles/controls.css`

<a id="n022"></a>

### n022 · `Buttons`

```text
nest — controls
The two interactive primitives the whole app is built from: .button and
.input. Everything clickable and everything typable takes its shape, its
colour and its states from this file, and nothing else defines them.

Before this existed there were four button rules and two input rules spread
across five stylesheets. They were near-identical, which is the problem —
near-identical is what drift looks like before anyone notices it. The audit
found a primary action that was a pill on one page and a rounded rectangle on
three others, two different secondary buttons (a pill on --surface-1 and a
rounded rectangle on --surface-2), three padding pairs across one set of
controls, and hover transitions running at two different durations depending
on whether the button was filled or outlined. None of that was a decision;
all of it was six copies of one idea aging separately.

The decisions this file makes

One shape.  --radius-full, for primary and secondary alike. The pill was
already the app's majority language — seven of the eight secondary controls
and the landing page's primary — and it is the shape that matches Nunito's
round counters and the nest mark. The alternative was making everything
--radius-sm, which would have meant changing more controls to reach a shape
that suits the type less.

One padding pair, for both variants: --space-3 --space-5. The two variants
share it rather than each getting their own because they appear side by side
in three places — the card form's Save/Cancel, the landing page's Log in/Sign
up, the delete confirmation's Delete/Keep it — and two buttons in one row
with different vertical padding are two different heights. It is the larger
of the pairs in use before, which puts every control in the app at roughly
48px tall: over the 44px that WCAG 2.5.5 asks of a touch target, where the
8px-vertical pair this replaced sat just under it.

One duration. --dur-fast on every state transition here, which is what
tokens.css says that step is for: "hover, focus, a button press". The
outlined buttons were running at --dur-base, the step above, so a filled
button and an outlined one responded to the same gesture at different speeds.

What is NOT here is anything about where a control sits. Margins, alignment,
flex behaviour and any surface correction for an unusual background stay with
the component — .not-found__link still owns its margin, .site-header__sign-out
still owns its flex: none, and .card__confirm still lifts the pills inside it
onto --surface-raised because that panel is a step up from the page. This
file is what a control looks like; the component is where it goes.

Imported in main.jsx after index.css and before any component stylesheet, so
a component can still override a value here by naming it — same specificity,
later in the cascade.
```

<a id="n023"></a>

### n023 · `.button`

```text
Buttons
Used by <button> and by the <Link>s that are buttons in everything but
element name — the landing page's two actions, the 404's way back, the
"Go to log in" after a signup. inline-flex with centred items rather than
text-align alone, because an <a> does not centre its own text the way a
<button> does, and the two have to be indistinguishable.
```

<a id="n024"></a>

### n024 · `.button--primary`

```text
The accent fill, for the one action a screen is asking for: submit a form,
add your first card, sign up.

--info, the token for neutral, non-financial UI signals, which is what a
submit button is — the money accents stay reserved for money. Text in --bg
rather than white, because the accent is a light blue and the page colour is
what reads on top of it.
```

<a id="n025"></a>

### n025 · `.button--secondary`

```text
The quiet outlined pill, for everything else: log out, edit, delete, cancel,
retry, go back. Offered rather than urged.

--surface-1 is the default ground. On the page background that reads as a
raised control; on a --surface-1 panel it reads as an outline, which is the
right weight for a secondary action sitting inside content.
```

<a id="n026"></a>

### n026 · `.button--danger`

```text
A modifier on the secondary, not a third variant. The destructive button in
the delete confirmation is the same quiet pill with the feedback colour on
its edge and its label — the panel around it is already the thing asking the
question, and a filled red button would be the loudest control in the app
attached to its least frequent action.

After .button--secondary in the file on purpose: the two hover rules carry
identical specificity, so this one wins by source order.
```

<a id="n027"></a>

### n027 · `.input`

```text
Inputs
One rule for every text, number and date field in the app. The auth forms and
the card form had a byte-identical copy of this each, in two files.

The range slider is deliberately not here. It is drawn from scratch rather
than styled — appearance: none plus one rule per engine for the track and the
thumb — and it shares none of these properties. See PayoffSimulator.css.
```

<a id="n028"></a>

### n028 · `.input[aria-invalid="true"]`

```text
A field the form is complaining about. The border is the only colour on the
input itself; recolouring the text would make what the person typed look like
the error, when the error is about the value, not the typing. Driven off the
aria-invalid attribute the component already sets, so the styling and the
accessibility tree cannot disagree about which field is wrong.
```

<a id="src-styles-tokens-css"></a>

## `src/styles/tokens.css`

<a id="n029"></a>

### n029 · `:root`

```text
nest — design tokens
Every visual decision in the app resolves to one of the custom properties
below. Components never write a raw hex code, font stack, or pixel value;
they reference a token. That indirection is the whole point: when a value
changes here, it changes everywhere at once, and nothing can drift out of
sync because there is no second copy of it anywhere.

These live on :root so they cascade to every element, including anything
React renders later. Imported once, first, in main.jsx — before index.css —
so the reset can consume them.
```

<a id="n030"></a>

### n030 · `--bg`

```text
-- Color ---------------------------------------------------------------
Dark by default. Money apps get looked at late at night and often for a
long time, so the base is a near-black with a hint of blue (#0a0a0c)
rather than pure #000 — pure black next to bright text produces halation
that makes small type harder to read.

Surfaces climb in four steps instead of using shadows. On a dark ground,
a drop shadow is invisible; elevation has to be expressed as *lighter*.
surface-1 is the page's cards, surface-2 nests inside them, and
surface-raised is for things that float (menus, modals, tooltips).

The border is the text color at 9% rather than a solid grey. A translucent
hairline picks up whatever surface sits behind it, so one token reads
correctly on all four levels — a solid grey would look right on exactly
one of them.

Text follows the same idea: a warm off-white (#ECE7DE, not #fff — pure
white on near-black is fatiguing) stepped down in opacity for secondary
and muted roles. Opacity keeps the hue consistent as emphasis drops.

The four accents are semantic, not decorative. Each one means a specific
thing in this product and is never used for anything else:
  debt      warm red-orange — money owed, the thing being paid down
  progress  green           — payments made, balances shrinking
  goal      amber           — targets and savings you are aiming at
  info      blue            — neutral, non-financial UI signals
They are deliberately desaturated versions of the obvious red/green/
amber/blue so a screen full of them stays calm; debt in particular is
a burnt orange rather than an alarm red, because owing money is a normal
state to be in, not an error.
```

<a id="n031"></a>

### n031 · `--text-muted`

```text
55%, not the 40% this started at. Every muted role in the app is real text
— figure labels, form hints, axis ticks, the utilisation scale line — and
all of it is set at --text-caption, which is well under the 18.66px that
would let it qualify as large text. At 40% the ratio against the four
surfaces measured 3.23:1 to 3.33:1, below the 4.5:1 that size needs. At
55% it clears everywhere: 5.28:1 on --bg, 5.24:1 on --surface-1, 5.10:1 on
--surface-2, and 4.81:1 on --surface-raised — which is the lightest ground
any muted text sits on, and so the worst case (the chart tooltip's month
label).

The cost is that the gap to --text-secondary narrows from 24 points of
opacity to 9. That is the correct trade: a three-step ramp whose bottom
step is unreadable is a two-step ramp with a decoration underneath it.
```

<a id="n032"></a>

### n032 · `--danger`

```text
-- Color: feedback -----------------------------------------------------
A separate group from the four accents above, and deliberately so.

--danger is the same hex as --debt today. That is not a duplication to be
tidied away later by pointing one at the other — they are two different
meanings that currently happen to agree on a colour. --debt means "this is
money you owe": it belongs to a balance, a payoff figure, a number with a
financial fact behind it. --danger means "something went wrong": a form the
server rejected, a sync that failed, an action that could not complete.
Nothing about a failed sign-in is debt, and nothing about a credit card
balance is an error.

Holding them as two tokens is precisely what lets them diverge. The day an
error state needs to shout louder than a balance figure, or the debt colour
shifts to fit a chart palette, it is one line changed here. Had both used
the literal #f26749, or had --danger been defined as var(--debt), that same
change would start with reading every component that uses it and deciding,
case by case, which ones meant "debt" and which meant "error". One is an
edit; the other is an audit.

--danger-bg is the same hue at 12% — enough to tint a panel so the message
reads as its own region, not so much that it competes with the text on top
of it. Translucent rather than solid, like --border, so the one value sits
correctly on any of the four surface levels instead of being tuned to one.
```

<a id="n033"></a>

### n033 · `--font-ui`

```text
-- Typography: families ------------------------------------------------
Nunito for the interface: a rounded humanist sans with generous counters.
It stays friendly at small sizes, which suits an app whose subject matter
(debt) is already stressful enough without a severe grotesque.

DM Mono for numbers. Any column of figures — balances, amounts, dates —
goes in the mono face so digits occupy identical width and decimal points
line up down the column. Prose never uses it.

Both stacks end in system fallbacks so the app is fully readable during
the font swap, and on a failed network it degrades to something with the
same broad proportions rather than to Times.
```

<a id="n034"></a>

### n034 · `--text-caption`

```text
-- Typography: sizes ---------------------------------------------------
Seven steps, no more. A fixed scale is what keeps a UI from accumulating
seventeen slightly different heading sizes over a year of feature work.

Body is 16px because that is the browser default and the point below
which mobile Safari zooms on focused inputs. Everything else is placed
relative to it: caption and label step down for metadata and form labels,
h3/h2/h1 step up for section, page, and screen titles, and display is
reserved for the one number per screen that matters most — a total
balance, a payoff date — where the size itself is the emphasis.
```

<a id="n035"></a>

### n035 · `--leading-body`

```text
-- Typography: line heights --------------------------------------------
Line height is inversely proportional to size. Running text needs 1.6 to
give the eye a clear path back to the start of the next line; a 32px
heading wrapping to two lines would look like two unrelated sentences at
that ratio, so it tightens to 1.2. Display sits at 1.0 — a single large
number should be exactly as tall as its own glyphs, with the surrounding
space controlled by margins instead.
```

<a id="n036"></a>

### n036 · `--space-1`

```text
-- Spacing -------------------------------------------------------------
A 4px base, nine steps, roughly doubling as it climbs. Every margin,
padding, and gap in the app is one of these; nothing is hand-tuned to a
stray 7px. The doubling means adjacent steps are visibly different, so
"one size up" always reads as intentional rather than accidental.

Rough roles: 1–2 sit inside a component (icon to label), 3–4 separate
elements within a card, 5–6 separate cards and sections, 7–9 are page
gutters and the vertical rhythm between major blocks.
```

<a id="n037"></a>

### n037 · `--radius-sm`

```text
-- Radius --------------------------------------------------------------
Softened corners throughout, matched to the rounded shapes in Nunito and
in the nest mark. Radius scales with the element: sm for inputs, chips,
and buttons, md for cards, lg for panels and sheets, xl for full-screen
modals. Keeping radius proportional to size is what stops a large panel
from looking like a scaled-up button. full is the pill — avatars, tags,
and progress tracks, where 999px just means "however round it can get".
```

<a id="n038"></a>

### n038 · `--border-width`

```text
-- Border width --------------------------------------------------------
One width, for every border in the app. A hairline is the only rule weight
this UI needs: on a dark ground, separation comes from the surface steps
and from --border's translucency, not from heavy strokes. Having it as a
token rather than a literal 1px means borders can be thickened everywhere
at once — for a high-contrast mode, say — from a single line.
```

<a id="n039"></a>

### n039 · `--dur-fast`

```text
-- Motion --------------------------------------------------------------
Three durations. fast (120ms) is for state that should feel instantaneous
— hover, focus, a button press. base (200ms) is the default for anything
that moves or changes size. slow (320ms) is for entrances: a sheet
sliding up, a modal appearing, where the movement itself is information.
Anything longer starts to feel like the app is thinking.

One easing curve for everything. It leaves fast and settles slowly, which
reads as responsive — the UI reacts the instant you touch it, then eases
into place. Using a single curve app-wide is what makes unrelated
animations feel like they belong to the same object.
```

<a id="n040"></a>

### n040 · `--dur-count`

```text
A fourth duration, an order of magnitude longer than the other three, and
deliberately not part of the same series. The three above are interface
timings — how long the UI takes to acknowledge you. This one belongs to a
single piece of content: the count-up on the dashboard's bleed meter,
where the movement is not feedback about an interaction but the thing
being said. Watching the monthly figure climb from nothing is what makes
it land as money accumulating rather than as a number that was already
there.

1200ms is long enough to read as counting rather than as a flicker, and
short enough that the settled figure is on screen before anyone has
finished reading the label above it. It is used exactly once in the app.

It lives here rather than as a constant in the component because it is a
motion decision, and every other motion decision is on this page.
hooks/useCountUp.js reads it back out of the cascade at run time, along
with --ease below, so the curve and the duration have one definition
shared by CSS transitions and by the one animation JavaScript drives.
```

<a id="n041"></a>

### n041 · `--focus-ring`

```text
-- Focus ---------------------------------------------------------------
The keyboard focus ring, as two tokens rather than as four literals
repeated in three files.

index.css draws this on :focus-visible for the whole app, which is enough
for every control whose focusable element is the thing on screen. Two are
not: the payoff toggle's radios and the range slider's thumb. A radio in
that toggle is a clipped 1px box — present in the accessibility tree and in
the tab order, but invisible — so the ring has to be forwarded to the pill
beside it; the slider's focusable box is a wide transparent strip, so the
ring has to be forwarded to the thumb. Both forward it with an explicit
outline of their own.

Those two rules used to copy the values out of index.css by hand.
PayoffStrategy.css said so, and said the moment to lift them into a token
was when a second component needed the same forwarding — which is exactly
what the slider is. So: one definition, three consumers, and a ring that
cannot end up two different widths depending on which control has focus.

The width is half of --space-1 rather than a number, on the same principle
as everything else here: 2px is the smallest ring that stays visible at a
2px offset, and it moves if the scale does.
```

<a id="n042"></a>

### n042 · `@media (max-width: 25rem) {`

```text
-- The narrow viewport ------------------------------------------------------
One breakpoint for the whole app, and it is written as a raw length because
it has to be: a media query is evaluated before the cascade, so a custom
property cannot be read in one. This is the single exception to the tokens-
only rule in this codebase, and keeping it to one value in one file is what
stops it from becoming several slightly different ones.

25rem is 400px at the default root size — the width below which the page
gutters, a panel's padding, and a figure at --text-display stop fitting
alongside each other. The screens this covers are the 320-390px phones.

One thing changes, and it is the scale itself rather than a layout: the
display step collapses onto h1. Nine mono digits at 48px are wider than a
320px screen can hold, and a currency figure wrapped across two lines reads
as two numbers rather than one. At 32px the same figure fits inside the
panel with room to spare, and it is still the largest thing on the screen by
a clear step — which is all the bleed meter needs to stay the focal element.

Only --text-display moves. Redefining --text-h1 here as well would silently
drag this with it: custom properties resolve at use time against the final
value in the cascade, so a --text-display pointing at an --text-h1 that was
itself reassigned in the same block would land on the reassigned value, not
on 32px. One override, no chain.
```

<a id="n043"></a>

### n043 · `@media (prefers-reduced-motion: reduce) `

```text
Reduced motion is an accessibility setting, not a preference: for people
with vestibular disorders, movement can cause real nausea. Rather than
auditing every animation individually, this collapses them all to ~0 at the
root. 0.01ms instead of 0 so transitionend/animationend still fire and any
JS waiting on them isn't left hanging. scroll-behavior goes back to instant
for the same reason smooth scrolling is a problem: the page moves on its
own.
```

<a id="src-components-cardform-jsx"></a>

## `src/components/CardForm.jsx`

<a id="n044"></a>

### n044 · `BLANK`

```text
The form for adding a card and for editing one. Same fields, same rules, same
component — an edit form that drifts from the create form is how a value
becomes enterable on one screen and impossible to correct on the other.

Why the values are strings

Every field is held as the string the person typed, and parsed only when the
form is checked. The alternative — parsing on each keystroke into a number —
cannot represent the states a half-typed number passes through. "12." is not
a number yet, and neither is "-" or "", but all three are reasonable things
to have on screen a moment before the value is finished. Parsing early turns
them into NaN and either erases what was typed or reports an error at someone
still in the middle of typing it.

When errors appear

Not while typing. The first check happens on submit; after that, the fields
are re-checked on every change, so a message disappears the moment its field
is fixed rather than at the next submit.

That ordering is the whole trick. Validating from the first keystroke means
telling someone their name is required while they are still typing the first
letter of it — a correct statement, delivered as an accusation, about a field
they are actively filling in. Waiting until submit means the first thing they
hear is a complete list of what is actually wrong; re-checking afterwards
means each item goes away as it is dealt with.
```

<a id="n045"></a>

### n045 · `BLANK`

```text
The empty form. Also the shape everything below expects, so the fields exist
as controlled inputs from the first render — swapping an input from undefined
to a value is what makes React warn about a control changing from uncontrolled
to controlled, and it loses the cursor position when it happens.
```

<a id="n046"></a>

### n046 · `toValues`

```text
The stored row turned back into form values.

Numbers become strings because that is what an input holds, and null becomes
"" because that is how an empty text field is spelled — value={null} is the
uncontrolled-input warning again. String() rather than toString() so a null
balance, which should not exist but is not worth crashing over, becomes
"null" in a field rather than an exception during render.
```

<a id="n047"></a>

### n047 · `toNumber`

```text
A typed string as a number, or NaN if it isn't one.

Number("") is 0, which is the trap this exists to avoid: an empty balance
would otherwise validate cleanly and save as a zero the person never entered.
An empty field means "nothing here", never "zero". The same goes for a field
holding only spaces.
```

<a id="n048"></a>

### n048 · `validate`

```text
Checks the whole form and returns a message per bad field — {} when it is
fine. Every rule here has a matching CHECK constraint on the table, and that
duplication is intentional: the constraints are what guarantee the data, and
these are what explain it, in time to fix it, in words about money rather
than about SQL.

The wording avoids naming the mistake ("invalid", "must satisfy") in favour
of saying what the field can hold. Someone reading this has mistyped a number,
not violated a rule.

Not exported. This module exports a component and nothing else, which is what
keeps Fast Refresh able to hot-swap it — see the note in context/authContext.js
for why that rule is worth following even for a function this small.
```

<a id="n049"></a>

### n049 · `if (`

```text
The due date is optional, so an empty field is a complete answer and there
is nothing to check. The one rule is about what is there, not whether it is.

A date input normally makes this unreachable — it holds "YYYY-MM-DD" or
nothing, with no third option. But an input type the browser does not
support falls back to a plain text box, and then whatever was typed is what
gets sent. Catching it here means that person is told what is wrong in
words, in place, instead of after a round trip that comes back as a
Postgres cast error.
```

<a id="n050"></a>

### n050 · `Field`

```text
One labelled input and its error, since there are six of them and the wiring
that makes an error reach a screen reader is easy to do five times out of six.

aria-invalid marks the field as wrong, and aria-describedby ties the message
to the input so it is read out on focus — without it the message is visible
text sitting near a field, related only by where it happens to be on screen.
Both are dropped, rather than set to false/"", when the field is fine.
```

<a id="n051"></a>

### n051 · `CardForm`

```text
`card` present means editing that card; absent means adding a new one.

onSubmit does the saving and resolves to an error sentence, or null if it
worked. Keeping the request in the parent is what lets this component be the
same on both paths — it knows how to collect and check a card, and nothing
about which query that turns into.
```

<a id="n052"></a>

### n052 · `nameRef`

```text
Opening this form is what moved focus off the button that opened it — that
button unmounts as the form appears, and a browser has nowhere to put focus
except back on <body>. From there the next Tab starts at the top of the
document, so a keyboard user's reward for opening a form is a trip through
the whole page to reach it.

Focusing the first field is the answer rather than focusing the form
element or its heading: the form was opened in order to type in it, and the
first field is where typing starts. It also scrolls the form into view for
everyone, which is worth having on a phone where an edit form opens well
below the fold.

Empty deps: on mount only. Re-running it would drag focus back to the name
field mid-edit on any re-render, which is the opposite of helping.
```

<a id="n053"></a>

### n053 · `<div>`

```text
The four numbers, paired up: two amounts, then the rate and the
payment. type="number" brings the numeric keypad on a phone and keeps
letters out of the field; inputMode="decimal" is what actually gets
the decimal point onto that keypad on iOS. step is what stops the
browser rejecting cents on its own — the default step of 1 makes
"1250.40" invalid to the browser's own validator.
```

<a id="n054"></a>

### n054 · `<Field>`

```text
On its own row rather than paired with another field: there is no
fifth number to sit beside it, and a date input stretched across the
full width of the form would be a very large box for a very small
value. The width is capped in the stylesheet instead.
```

<a id="src-components-carditem-jsx"></a>

## `src/components/CardItem.jsx`

<a id="n055"></a>

### n055 · file overview

```text
One card in the list: what it holds, and the two things you can do to it.

`rank` and `heat` both come from the parent and neither is computed here.
The rank is this card's place in the selected payoff order, which only the
list knows; the heat is where its APR sits among every card's, which only
the list can compare. Both arrive null when there is nothing to say — too
few cards for an order, or a rate that cannot be read — and both are simply
not drawn in that case.

Editing is not handled here. The parent swaps this component out for a
<CardForm> when a card is being edited, so there is one form on the page at a
time and this component stays what it looks like — a card being displayed.
Deleting is handled here, because the confirmation is part of the row.
```

<a id="n056"></a>

### n056 · `Figure`

```text
A label above its number.

<dl> rather than a stack of divs: a description list is exactly what this is —
terms and the values belonging to them — and it means a screen reader reads
"Balance, one thousand two hundred fifty dollars and forty cents" instead of
two unrelated strings that happen to sit near each other.

The mono face is on the value only. Digits in DM Mono are all one width, so
the figures line up down the column no matter what they are; running the
labels through it too would just make the words worse.

`tone` names what a figure means, and the stylesheet decides what that looks
like. It is a prop rather than a :first-child rule because which figure is
money owed is a fact about the data — reordering the list below should not
silently move the colour onto whatever ends up first.

Two tones are used: "debt" for the balance, which is money owed, and
"progress" for a utilisation that is within the threshold, which is the one
thing on a card worth reading as good news. Everything else passes no tone
and stays in the ordinary text colour. Colouring all six figures would be
the same as colouring none of them, since nothing would stand out.
```

<a id="n057"></a>

### n057 · `dueDate`

```text
null when the card has no due date, which is the normal state of a card
nobody has entered one for. The <Figure> below is skipped entirely in that
case: no row, no label, no dash. A placeholder would put an empty promise
on screen — a labelled slot implies there is something that belongs in it,
and for most cards there simply isn't.
```

<a id="n058"></a>

### n058 · `wasConfirming`

```text
Whether the confirmation was open on the previous render, so the effect
below can tell "it just closed" from "it has never been open". A ref rather
than state: it is read inside an effect to decide what that effect does,
and storing it in state would schedule a render for a value nothing draws.
```

<a id="n059"></a>

### n059 · `useEffect(() => {`

```text
Both directions of the confirmation swap, because both of them replace the
button that was focused with a different one.

Opening: pressing Delete removes that button from the page and puts the two
confirmation buttons where it was, which drops keyboard focus onto the body
— leaving anyone not using a mouse with no idea where they are and a
question on screen they cannot answer without tabbing from the top.

Focus moves to "Keep it", the harmless choice. Never to the confirm button:
someone who pressed Delete and then Enter — or Space, still held from
activating the first button — would have deleted a card in one gesture
without reading the question.

Closing: "Keep it" unmounts itself, so focus has to be put back on the
Delete button it came from. That is the rule the whole app follows now —
a control that dismisses something returns focus to the control that
summoned it — and it is what makes backing out of the confirmation cost one
keystroke instead of a walk down the page.

A failed delete lands here too: the request sets confirming back to false,
so focus returns to Delete with the error message announced beside it.
```

<a id="n060"></a>

### n060 · `useEffect(() => {`

```text
Set by the list when this card's edit form closes. The Edit button that
opened that form was unmounted along with the whole card, so the focus has
to be restored by the card that takes its place — this one, freshly
mounted, which is the only thing holding a reference to the new button.

See the note in CardList.jsx on why the request is a card id passed down
rather than a ref held up there.
```

<a id="n061"></a>

### n061 · `{rank !== null && rank !== undefined && `

```text
The payoff rank, and the card's APR read as a temperature.

Two facts in one badge because they are two halves of one question
— which card to pay, and how much this one is costing to leave
alone — and because a card with a rank chip and a separate heat
swatch would be two decorations competing for the same corner.

The number is stated in words for anyone not reading the colour,
and the colour is never the only thing saying anything: the rank is
a digit, and the rate it shades is printed in full among the
figures below. Someone who cannot tell the shades apart loses
nothing but the glance.
```

<a id="n062"></a>

### n062 · `style={heat === null ? undefined : { "--`

```text
The heat as a bare number, for the stylesheet to turn into an
opacity — the same division of labour the utilisation bar uses
for its width. A string rather than a number because React
appends "px" to numeric style values for properties it does not
recognise as unitless.

Left unset when the APR cannot be read, so the rule's own
default takes over and the badge draws cold rather than
inventing a temperature for a rate nobody knows.
```

<a id="n063"></a>

### n063 · `{growing && (`

```text
The one thing on a card that changes what someone should do rather
than describing where they are: paying the minimum on this card
leaves the balance larger than it started.

A badge on the card rather than a warnings section further down the
page, because the fact belongs to this card and is meaningless
without it — a list of alerts elsewhere would make the reader carry
a card's name from one part of the screen to another to act on it.

The feedback tokens, not --debt. Every other number on this card is
a measurement of money owed, which is an ordinary state to be in;
this is a warning that something is going wrong, which is what
--danger is for. See the note in tokens.css on why the two are held
apart even while they share a value.
```

<a id="n064"></a>

### n064 · `{utilization !== null && (`

```text
Straight after the two figures it is the ratio of, and skipped
entirely when there is no usable credit limit to divide by — the
same reasoning as the due date below. A labelled slot implies there
is something that belongs in it.

Same colour rule as the overall figure in the summary above, from
the same function: over 30% is --debt, at or under is --progress.
Two thresholds that agreed by coincidence would be one bug away
from disagreeing.
```

<a id="src-components-cardlist-jsx"></a>

## `src/components/CardList.jsx`

<a id="n065"></a>

### n065 · `CardList`

```text
The cards section of the dashboard: the list, the form that adds to it, and
the three states a list fetched over a network can be in before it is a list.

Where the cards come from

From props, since the dashboard grew a summary above this section that is
computed from the same rows. The request, the loading and error states, and
the three writes all live in hooks/useCards.js now, called once by the page —
see the note there for why one fetch shared beats two components each
fetching their own.

What stayed here is the state that is genuinely about this section: which
form is open. The page has no interest in whether a card is being edited, and
lifting that too would be lifting for its own sake.

Loading, error, empty

These are four different things and each gets its own screen:

  loading   The request is in flight. We do not know what is there yet.
  error     The request failed. We still do not know what is there.
  empty     The request succeeded and the answer is "no cards".
  list      The request succeeded and there are cards.

The two easy mistakes are collapsing the first three into one blank area, and
collapsing empty into loading — both of which show a signed-in person a page
that appears to have lost their data. `cards.length === 0` is meaningless on
its own: it is the state before the answer arrives, the state after a failure,
and the state of a genuinely empty account, and those call for a wait, a
retry, and an invitation respectively. Only `loading` and `error` can tell
them apart, which is why both are passed in rather than being inferred.

The same distinction ProtectedRoute draws between "don't know yet" and
"nobody", one layer down.

The order, and the two things drawn from it

This section does not sort. The array arrives in the order the selected
payoff strategy puts it in — the page owns that choice because the toggle
above the list shows it too — so a card's position here *is* its payoff
rank, and the rank passed to each card is simply where it sits.

That is deliberately not the same thing as its heat. The rank comes from the
order; the heat comes from the APR, whichever order is selected. Under
snowball they visibly disagree, and that disagreement is the honest picture:
the expensive card glowing three rows down is exactly what snowball costs
you, and hiding it by shading the list top-to-bottom would turn the colour
into a second copy of the rank rather than a fact about the rate.
```

<a id="n066"></a>

### n066 · `const [adding, setAdding] = useState(fal`

```text
Which form, if any, is open. Only one can be: `adding` for a new card, and
`editingId` for the card being edited, which renders in that card's place.
Opening either closes the other, so the page never asks for two cards at
once with two Save buttons that look alike.
```

<a id="n067"></a>

### n067 · `const [returnFocusTo, setReturnFocusTo] `

```text
Where focus goes when a form closes

Every control in this section that opens a form removes itself from the
page in the act of doing it: "Add a card" is hidden while the add form is
up, and an edited card is replaced wholesale by the form. So when the form
closes there is nothing left holding a reference to the button that opened
it — it is a different DOM node by then, freshly mounted.

Hence a *name* rather than a ref: this records which control should take
focus, and the thing that owns that control focuses it once it exists.
{ kind: "add" } is resolved here, because the add button is rendered here.
{ kind: "card", id } is resolved by the CardItem with that id, which is the
only component that can hold a ref to its own Edit button.

A fresh object every time, deliberately: two consecutive edits of the same
card have to look like two different requests to the effect below, and
{ kind: "card", id } === { kind: "card", id } is false, which is exactly
the behaviour wanted.
```

<a id="n068"></a>

### n068 · `addRef`

```text
One ref, two buttons — the header's "Add a card" and the empty state's "Add
your first card". They are the same action worded for two situations and
are never on the page at the same time, so whichever is mounted is the one
this points at, and "put focus back on the add control" needs no idea which
of the two it is.
```

<a id="n069"></a>

### n069 · `useEffect(() => {`

```text
Only the "add" kind is resolved here. The card kind is handled by the
CardItem holding that id, which is the only component with a reference to
its own Edit button.

The request is never cleared, and does not need to be. This effect runs
when `returnFocusTo` changes identity, and a new request is always a new
object — so it fires exactly once per request and never again on an
unrelated re-render. Clearing it would mean a setState inside an effect
whose only purpose is to undo the render that just happened: a second pass
through the whole section to write a value nothing draws. What is left
behind is simply the last request made, which is a true statement about the
component and a harmless one.

Nothing happens if the target is not on the page — a card deleted from
under a pending request, say. focus() is optional-chained, and that is the
right failure: focus stays where the browser put it rather than jumping
somewhere arbitrary.
```

<a id="n070"></a>

### n070 · `handleCreate`

```text
The three writes that close a form when they succeed. The write itself
belongs to the page — the summary above recomputes from the same array —
but "and then put the form away, and put focus back" is this section's
business, so it is wrapped here rather than being something useCards() has
to know about.

Each returns an error sentence for the form that asked, or null if it
worked. The form owns showing that message, since it belongs next to the
fields that produced it.
```

<a id="n071"></a>

### n071 · `handleDelete`

```text
Deleting has no form to close, but it does destroy the button that was
focused — the Delete that was pressed goes with the card. There is no
"control that opened this" to go back to, so focus lands on the section's
own add control: the nearest thing still on screen, and the action someone
is most likely to want next on a list they are curating.
```

<a id="n072"></a>

### n072 · `{!loading && !error && cards.length > 0 `

```text
The header's Add button appears only once there is a list to add to.
With no cards the invitation below is the way in, and two buttons
offering the same thing on an otherwise empty screen is one too
many. It also goes away while the form is open, since the form is
the thing it opens.
```

<a id="n073"></a>

### n073 · `{!loading && !error && cards.length === `

```text
The empty state. Not an apology, and not "no records found" — there is
nothing wrong here. Someone has just signed up and has not told us
anything yet, so the screen says what to do first and what it gets
them.
```

<a id="n074"></a>

### n074 · `rank={cards.length < RANKABLE_MINIMUM ? `

```text
Position in the list, one-based, and null when there are too
few cards for an order to mean anything — the same threshold
that decides whether the toggle above is on screen at all,
from the same constant, so a card can never be numbered by a
control the reader cannot see.
```

<a id="n075"></a>

### n075 · `heat={aprHeat(card, cards)}`

```text
Computed against the whole list rather than passed down from
the page, because it is a fact about this card among these
cards. lib/finance.js does the arithmetic; this hands it the
set to compare against.
```

<a id="src-components-cards-css"></a>

## `src/components/Cards.css`

<a id="n076"></a>

### n076 · `The section`

```text
The cards section of the dashboard: the list, one card, and the form shared
by adding and editing. One stylesheet for the three components because they
are one region of one screen — splitting them into three files would mean
three places to look for the spacing that holds them together.

Same rule as everywhere else in this app: no hex codes, no raw pixels.
Anything not literally on the scale is written as a multiple of a token so it
moves when the scale does.
```

<a id="n077"></a>

### n077 · `Loading and error`

```text
Adding a card, retrying a failed request, editing and deleting a row are all
.button .button--secondary from styles/controls.css — the quiet outlined pill
the whole app uses for an action it offers rather than urges. There is
nothing to add here for any of them: the classes carry the shape, the colour
and the states, and none of these three needs positioning of its own.

The accent fill is kept for the empty state's invitation and for the form's
submit, which are the moments something actually happens.
```

<a id="n078"></a>

### n078 · `.cards__empty-action`

```text
The one place an empty screen offers, so it gets .button--primary rather than
the quiet pill — there is nothing else here for it to compete with. All this
adds is the space above it: the invitation and its action are one block, and
the gap the column gives every child is not quite enough to make the button
read as the end of the sentence above rather than as the next line of it.
```

<a id="n079"></a>

### n079 · `.card__rank`

```text
The payoff rank, heat-coded by APR

One badge carrying two things: the number is where this card sits in the
selected payoff order, and the warmth is where its APR sits among every card
the person holds. See the note in CardList.jsx on why those are two facts and
not one — under snowball they deliberately disagree.

--heat arrives from the component as a bare fraction, 0 for the mildest rate
on the account and 1 for the worst. Turning it into a colour happens here,
for the same reason the utilisation bar's width does: the component's job
ends at the ratio, and a stylesheet is the thing that draws.

No new colour. --debt at varying strength, which is the token for money owed
and exactly what a rate is a measure of — mixing toward transparent rather
than toward a second hue means a cool card is less of the same statement, not
a different one.
```

<a id="n080"></a>

### n080 · `--heat-floor`

```text
The band the heat is drawn across, as a share of --debt.

Neither end is an extreme, and both ends are chosen by contrast rather than
by taste. The floor is not 0 because the mildest rate on the account is
still a rate, and a badge mixed all the way to transparent would read as an
empty circle rather than a cool one. The ceiling is not 100% because the
rank sits on top of this in --text: at full --debt that pairing falls to
about 2.4:1, well under the 4.5:1 a small figure needs, and the number on
the hottest card — the one the whole feature exists to point at — would be
the hardest one to read. At 55% it stays above 5:1 on the card's surface.

The ring carries the rest of the range instead. Nothing is printed on it,
so it can run to full strength, and it is what makes the worst card read as
hot rather than merely warm.
```

<a id="n081"></a>

### n081 · `.card__rank-label`

```text
The rank in words, for assistive technology, which has no way to read a
position from a shade or a bare digit floating beside a heading. The digit
above is aria-hidden and this is announced instead — the same split the
bleed meter makes between its animated figure and its settled one, and the
same technique, which is why the values below are its constants rather than
design ones.
```

<a id="n082"></a>

### n082 · `display: grid;`

```text
Two figures across on the dashboard's column width, four if the card is
ever given a wider one. auto-fit with a minimum column width does that
without a breakpoint: the browser fits as many columns as will hold their
contents and wraps the rest.

The minimum is set by the widest amount these columns have to hold, not by
the average one. numeric(12,2) goes into the millions, and a column sized
for "$1,250.40" breaks "$9,840,123.50" across two lines — which, in the
mono face, reads as two numbers rather than one. Wide enough for the worst
case is the only width that is right for all of them.
```

<a id="n083"></a>

### n083 · `.card__figure-value--debt`

```text
The two toned figures. The balance is money owed, so it gets --debt: a burnt
orange rather than an alarm red, on purpose, because carrying a balance is an
ordinary state to be in, not an error.

Utilisation takes whichever of the two the threshold puts it on — over 30% is
--debt for the same reason the balance is, at or under is --progress, the
token for balances shrinking. It is the one figure on a card that can be good
news, and the only one that changes colour with its value.

Everything else stays in the ordinary text colour. Colouring every figure
would mean colouring none of them, since nothing would stand out.
```

<a id="n084"></a>

### n084 · `.card__flag`

```text
A badge on the card, sitting between its name and its figures — above the
numbers because it is a conclusion drawn from two of them, and reading it
after the fact it explains would be reading them in the wrong order.

The feedback tokens rather than --debt, which is what every other coloured
thing on this card uses. The distinction is the one tokens.css draws: the
balance beneath is money owed, an ordinary state; this is a warning that a
payment plan is not working, which is a different kind of statement and gets
a different colour, even though the two happen to resolve to the same hex
today.

The tint and hairline are what make it a badge rather than a red sentence.
Colour alone carrying a warning fails for anyone who cannot distinguish it,
which is why the message says the whole thing in words: the styling is
emphasis on a sentence that already stands on its own.
```

<a id="n085"></a>

### n085 · `.card__confirm .button`

```text
The one place a control needs a correction for the surface under it. The
confirmation sits on --surface-2, so a pill on the shared --surface-1 would
sink into it rather than reading as a button; both pills inside step up a
level. Position and context, which is what a component stylesheet is for —
the shape and the states still come from controls.css.

The hover has to be restated because this selector and .button--danger:hover
carry the same specificity and this file is imported later, so without it the
background above would win over the hover the shared rule defines.
```

<a id="n086"></a>

### n086 · `max-width: 100%;`

```text
A date is a fixed-width value, so the field is sized to it rather than to
the form. Stretched across the full width it would read as the largest
input on screen while holding the smallest value on it.

No max-width on a narrow screen: below roughly this width the cap would
start fighting the form's own gutters, and the field should simply fill the
column like every other one.
```

<a id="n087"></a>

### n087 · `color: var(--danger);`

```text
Deliberately not the tinted panel used for server errors. A field message
sits directly under its input, where the panel's padding and border would
push the next field away and make one bad field reflow the whole form.
Colour is not carrying this alone either: aria-invalid and
aria-describedby in the JSX are what tie the message to the input for
anyone who cannot see the red.
```

<a id="n088"></a>

### n088 · `.card-form__actions`

```text
Save and Cancel are .button--primary and .button--secondary. They were the
clearest case for the shared file: this pair was a rounded rectangle on
--surface-2 with --space-3 padding, while the Edit and Delete pair one card
above was a pill on --surface-1 with --space-2 — two secondary buttons, a few
hundred pixels apart, agreeing on nothing.
```

<a id="src-components-debtcommandcenter-css"></a>

## `src/components/DebtCommandCenter.css`

<a id="n089"></a>

### n089 · `The panel`

```text
The dashboard's summary panel: the bleed meter and the utilisation bar.

Tokens only, same rule as every other stylesheet here. Anything not literally
on a scale is written as a multiple of a token so it moves when the scale
does.

The one place a ratio becomes a length

The bar's fill and its threshold mark are positioned from custom properties
holding raw ratios — 0.42 and 0.3 — set on the element by the component. The
multiplication into a percentage happens here, in calc().

That is on purpose, and it is the reason there is no arithmetic in
DebtCommandCenter.jsx. Writing style={{ width: `${ratio * 100}%` }} would put
a multiplication by 100 in a component, in a codebase whose whole convention
is that the conversion between a ratio and a percent happens in exactly one
file. calc(var(--fill) * 100%) is not that conversion: it is a ratio being
turned into a length by the thing that draws lengths, which is what CSS is
for. The number never stops being a ratio on its way here.
```

<a id="n090"></a>

### n090 · `gap: var(--space-2);`

```text
Tight, because the label, the figure and the two lines under it are one
statement. The utilisation block below buys its own separation back with a
margin, so the grouping reads as "one big thing, then a smaller thing"
rather than as four evenly spaced paragraphs.
```

<a id="n091"></a>

### n091 · `.command-center__label`

```text
Set in the interface face, not the mono one. The mono face is for digits;
running it through a line of prose would make the words worse and would blur
the distinction that makes the figure below read as a number rather than as
more text.
```

<a id="n092"></a>

### n092 · `.command-center__settled`

```text
The settled figure, exposed to assistive technology and to nothing else.
See the note in DebtCommandCenter.jsx for why the animated digits are hidden
and this is read instead.

These are the technique's own constants rather than design values, which is
why they are not tokens: a 1px box is the smallest one that reliably stays in
the accessibility tree, and clip-path removes it from view without removing
it from the document the way display: none would. Nothing here is a decision
about how the app looks.
```

<a id="n093"></a>

### n093 · `font-size: var(--text-h3);`

```text
A long step down from display, and the drop is doing the work: the annual
figure is the same fact over a longer horizon, so it should read as a
consequence of the number above rather than as a second headline
competing with it.
```

<a id="n094"></a>

### n094 · `flex-wrap: wrap;`

```text
"Credit used" is uppercase and letterspaced, and a utilisation over the
limit runs to four characters; on a 320px screen the two together are
within a few pixels of the panel's inner width. Wrapping is the only
outcome here that does not push the page sideways.
```

<a id="n095"></a>

### n095 · `.usage__value--high`

```text
Above 30%. --debt rather than --danger: a high utilisation is a fact about
money owed, not a failure of anything — see the note in tokens.css on why the
two are separate tokens even while they share a value. The only thing on this
screen that gets the feedback tokens is the growing-balance flag on a card,
which is a warning rather than a measurement.
```

<a id="n096"></a>

### n096 · `padding-block: var(--space-1);`

```text
Room for the threshold mark, which stands taller than the track it crosses
so it is legible against the panel as well as against the fill. Without
this the flex gap above and below would be measured to the track instead
and the mark would sit tight against its neighbours.
```

<a id="n097"></a>

### n097 · `width: min(calc(var(--fill) * 100%), 100`

```text
The ratio, turned into a length. min() caps the draw at the full track
without capping the number: a balance over its limit is a real thing that
lib/finance.js deliberately does not clamp, and the percentage above stays
honest about it — 112% in text, a full bar underneath, because there is no
more bar to draw.
```

<a id="n098"></a>

### n098 · `.usage__threshold`

```text
The 30% line, drawn across the track at the ratio the component passes in.

--text at full strength because it is the one value legible against all three
things it can sit on: the empty track, a green fill, and an orange one. It
also extends past the track top and bottom, which both makes it findable when
the fill is nowhere near it and stops it reading as a gap in the bar.
```

<a id="src-components-debtcommandcenter-jsx"></a>

## `src/components/DebtCommandCenter.jsx`

<a id="n099"></a>

### n099 · `DebtCommandCenter`

```text
The dashboard's summary, above the list of cards.

Two figures, in a deliberate order of weight. The monthly interest is the
focal element of the whole screen — the largest thing on it, in the debt
colour, counting up as the page loads. The utilisation bar sits underneath
at a fraction of the size. Everything else on the dashboard is smaller than
both.

That ranking is the design. A dashboard that gives six numbers equal
prominence is six numbers nobody reads; this one answers a single question
first — what is this costing me — and offers the rest as context for it.
Interest is the right question to lead with because it is the figure a
statement never states. A statement shows a balance, a minimum, and a due
date, and the cost of waiting is spread invisibly across all three.

No arithmetic here

Every number on screen comes out of lib/finance.js and goes straight into a
formatter from lib/format.js. This component decides what to show and how
prominently; it never decides what a figure is. The two places that look
like exceptions are not:

  The bar's width is set through a CSS custom property holding the raw
  ratio, and the multiplication into a percentage happens in a calc() in the
  stylesheet. That is a unit conversion at the point of drawing, not a
  calculation — see the note in DebtCommandCenter.css.

  The count-up interpolates toward the total each frame, in
  hooks/useCountUp.js. That is animation timing, not finance; the number it
  counts to is the one finance.js produced.
```

<a id="n100"></a>

### n100 · `countingRef`

```text
The count-up writes into the element this ref lands on. Called before any
of the early returns below it, because a hook has to run on every render or
React loses track of which call is which; it does nothing for the null it
receives while the cards are loading, and nothing for a ref that is not
attached to anything in the branches that return early.

formatCurrency is passed rather than called: the hook formats each frame's
figure itself, and it can only be trusted not to restart the count because
that function is defined once at module scope in lib/format.js.
```

<a id="n101"></a>

### n101 · `if (error) return null;`

```text
A failed request is reported once, by the list below, next to the button
that retries it. Repeating the message here would be the same failure
stated twice on one screen, and a summary of numbers we do not have is not
a thing to render at all.
```

<a id="n102"></a>

### n102 · `if (loading) {`

```text
Not a spinner and not an empty box: a line of text the same shape as the
panel that replaces it, so the page below does not jump when the figures
arrive. This is also why the summary is not simply hidden while loading —
it is the tallest element on the screen, and appearing late would push the
entire dashboard down under the reader's eye.
```

<a id="n103"></a>

### n103 · `if (cards.length === 0) {`

```text
Nobody's first dashboard should open on a wall of zeros. "$0.00 a month"
is arithmetically correct for an account with no cards and reads as a
finished answer — the best possible one — rather than as a screen waiting
to be filled in. An invitation says the same thing honestly.

No button on it, deliberately. The list immediately below is already
offering "Add your first card", and two buttons doing one thing on an
otherwise empty screen is one too many — the same call CardList makes
about its own header button.
```

<a id="n104"></a>

### n104 · `<span>`

```text
The animated digits are hidden from assistive technology and the
settled figure is exposed instead. A screen reader has no way to
watch a number climb — it would either announce the value at
whatever instant it was asked, which is a figure that was true for
one frame, or, in a live region, read seventy of them. The count is
a visual argument; the fact is the total.

The animated span renders empty and is filled by the hook before
the browser paints, so there is no frame in which it is blank —
see hooks/useCountUp.js on why that is a layout effect.
```

<a id="n105"></a>

### n105 · `<p>`

```text
Only the amount is in the mono face. The rule this app holds to is
that digits go in DM Mono so they line up, and prose never does — a
whole sentence set in it reads as a code sample, and the figure stops
standing out from the words around it precisely because they now
share its texture.
```

<a id="n106"></a>

### n106 · `style={{`

```text
The raw ratio, handed to CSS as a number. Strings rather than
numbers because React appends "px" to numeric style values for
properties it does not recognise as unitless, and "0.42px" is
not a ratio.
```

<a id="n107"></a>

### n107 · `aria-hidden="true"`

```text
The percentage is already on screen as text directly above, and
the threshold is stated in words directly below. The bar adds
nothing an assistive technology cannot already read, so it is
decoration here rather than content — announcing it would be the
same figure a third time.
```

<a id="src-components-payoffsimulator-css"></a>

## `src/components/PayoffSimulator.css`

<a id="n108"></a>

### n108 · `The panel`

```text
The payoff simulator: a slider, a row of figures, and the chart under them.
Tokens only, same rule as every other stylesheet here. Anything not literally
on a scale is written as a multiple of a token so it moves when the scale
does.

Where the chart's styling lives

Recharts draws an SVG and, left alone, decides how it looks: a sans stack it
chose, a font size in pixels, a grey it picked. None of those come from this
app's tokens, and none of them can be reached from the component without
writing raw numbers into JSX.

So the split is the same one the rest of the app uses. Colour that belongs to
a *series* — the two line strokes and their swatches — is passed from the
component, because the line, the legend and the tooltip have to agree on it
and that agreement is the component's job; the values it passes are var()
references, so they still resolve from tokens here. Everything else — the
type on the axes, the grid, the tooltip's surface, the shape of the whole
thing — is styled below by selecting the elements Recharts renders. CSS beats
a presentation attribute, so these rules win over whatever the library set,
without a prop for each one.
```

<a id="n109"></a>

### n109 · `padding: var(--space-5);`

```text
A card's padding and a card's radius, not the summary's. This panel used to
carry both of the summary's — the roomier --space-6 padding and
--radius-lg — which made the two of them read as a matched pair with the
card list in between, and a screen with two focal elements has none.
--radius-lg and the extra padding now belong to the bleed meter alone; this
is a card like every other panel on the page, and the thing that makes it
worth reading is what it says rather than how it is framed.
```

<a id="n110"></a>

### n110 · `flex-wrap: wrap;`

```text
The label is uppercase and letterspaced and the amount is a five-figure
currency string; below about 360px the pair is wider than the panel they
sit in. Wrapping puts the amount on its own line under the label, which is
where it would have gone anyway — pushing the panel past the edge of the
screen is the only other thing a flex row can do here.
```

<a id="n111"></a>

### n111 · `.simulator__amount`

```text
The slider's value, and the second-largest number on the dashboard after the
bleed meter. It is large because it is the thing being changed: during a drag
it is the only part of the panel someone is looking directly at, and every
other figure here is downstream of it.

Tabular figures, which matters more here than anywhere else in the app. The
value changes forty times across the track, and without them "$1,000" is
wider than "$975" — so the number would shuffle sideways under a moving
thumb. tabular-nums pins every digit to the same width and the amount stays
still.
```

<a id="n112"></a>

### n112 · `font-size: var(--text-h2);`

```text
--text-h2, down a step from the --text-h1 this was. It is still the largest
figure on the panel and still the second-largest on the dashboard, which is
what the note below is about — but at h1 it was one step from the bleed
meter's display and read as a second headline rather than as a control's
value. The meter is the focal element on this screen; the gap has to be
visible for that to be true.
```

<a id="n113"></a>

### n113 · `.simulator__slider`

```text
The track and thumb are drawn from scratch, which a range input requires:
there is no cross-browser way to restyle the native control, only to replace
its appearance entirely. appearance: none removes the platform widget and
makes the rules below the whole of what is rendered.

The input keeps its behaviour throughout — this changes how it looks, not
what it is.
```

<a id="n114"></a>

### n114 · `.simulator__slider::-webkit-slider-runnable-track`

```text
One declaration block per engine, because a selector list containing an
unrecognised vendor pseudo-element is dropped whole by every browser that
does not know it. Sharing one rule between ::-webkit-slider-runnable-track
and ::-moz-range-track would mean neither of them applying anywhere. It is
the one duplication in this file and it is not optional.
```

<a id="n115"></a>

### n115 · `.simulator__slider::-webkit-slider-thumb`

```text
The thumb in --progress, the same token as the line it drives. Dragging it
right is the act the green line on the chart is the result of, and colouring
them alike is what ties the control to the outcome.

The negative top margin centres the thumb on the track: WebKit aligns a thumb
to the top of the runnable track rather than its middle, so it is pulled up
by half the difference between the two heights. Firefox centres it for us,
which is why its rule has no margin.
```

<a id="n116"></a>

### n116 · `.simulator__slider:focus`

```text
The app-wide :focus-visible rule in index.css outlines the input's box, which
here is a wide transparent strip rather than the thing on screen. The ring
goes on the thumb instead, which is what a keyboard user is actually moving.

From the same token the app-wide rule uses — see tokens.css. This is the
second component to forward the ring rather than take it on the focused
element itself, which is what turned those values into a token.
```

<a id="n117"></a>

### n117 · `.simulator__scale`

```text
The two ends of the range. Muted and small: they are there so the track has a
scale, and someone who wants to know the current value reads the large figure
above it. Hidden from assistive technology in the component — the input
already announces its own min and max.
```

<a id="n118"></a>

### n118 · `.simulator__figures`

```text
auto-fit rather than a fixed count, because this row holds four cells
normally and one when the debt never clears.

The minimum is set wide — two columns' worth inside the dashboard's page
width, not four. That is a deliberate trade of density for legibility: at
four across, a cell is narrow enough that "February 2030" wraps onto two
lines and "Months sooner" breaks after the first word, so the row reads as
eight ragged fragments instead of four figures. Two-up gives every value a
line to itself, and pairs them the way they are meant to be read — the plan
on the top row, what it bought underneath. Narrower than that and they stack
one per line, which is the right answer on a phone.
```

<a id="n119"></a>

### n119 · `.simulator__value--progress`

```text
The two toned variants. The figures they mark are the ones that are not
simply facts about a plan: a saving is a gain, and a debt that never clears
is the one alarming outcome this panel can report. The untoned figures — the
date and the interest paid — stay at full-strength text, which is what keeps
these two reading as marked at all.
```

<a id="n120"></a>

### n120 · `.simulator__verdict`

```text
The sentence that explains an unusual result. Secondary rather than muted: it
is the only explanation on the panel, and in the case that matters most — a
debt the minimums never clear — it is carrying the single most important
thing this screen has to say.
```

<a id="n121"></a>

### n121 · `.simulator__verdict-strong`

```text
The clause that is the actual finding, lifted out of the sentence around it.
Full-strength text and weight rather than a colour: --debt would read as a
warning about the extra payment, which is the one thing in that sentence
that is working.
```

<a id="n122"></a>

### n122 · `.simulator__chart`

```text
The chart's height, here rather than as a pixel count passed to
ResponsiveContainer — so it is a multiple of the spacing scale like every
other dimension in the app. Tall enough that a 47-month curve has a shape;
short enough that the panel still ends on the same screen it started on.
```

<a id="n123"></a>

### n123 · `.simulator__tick`

```text
The axis type. This is the rule the note at the top of the file is about:
Recharts renders these <text> elements with its own font family and a size in
pixels, and selecting them here is what brings them back under the tokens.

The mono face because they are digits — the same rule the rest of the app
follows — and tabular figures so the y-axis labels sit on a common right
edge instead of ragging by a fraction of a character.
```

<a id="n124"></a>

### n124 · `float above the page, which is exactly w`

```text
Recharts draws each axis line as a <line> with the stroke passed from the
component. The tick marks themselves are turned off there, leaving the axis
as a single hairline in --border — the same weight as the grid, which is what
keeps the plot's frame from outweighing the data in it.
```

<a id="src-components-payoffsimulator-jsx"></a>

## `src/components/PayoffSimulator.jsx`

<a id="n125"></a>

### n125 · file overview

```text
The payoff simulator, at the bottom of the dashboard.

It is last on the page because it is the only part of the dashboard that is
not a fact. Everything above it reports what is true right now — what the
debt costs, what the cards are, which order to pay them in — and this asks a
question instead: what happens if you put more at it. That belongs after the
facts, not among them.

One control, four figures, one chart. The slider is the whole interface: no
text field to type a number into, no form to submit, no "calculate" button.
Someone dragging it is not entering data, they are looking for the point
where the answer changes, and every one of those affordances would put a
step between the drag and the answer.

Two simulations, every render

The panel is a comparison, so it runs the model twice: once at the slider's
value, and once at zero. The second one is the baseline — what happens if
nothing changes — and it is what "saved" is measured against. Neither figure
means anything alone: $4,000 of interest is not good or bad until you know
the alternative was $11,000.

Both are memoised on the inputs they actually depend on, which is why the
baseline does not recompute while the slider moves — it does not depend on
the slider. A run is a few hundred iterations over a handful of cards, so
this is cheap either way; the memo is here to keep a drag from doing work it
does not need rather than to rescue it from being slow.

No arithmetic on money here, with two exceptions that prove the rule: the
two "saved" figures are a subtraction of one result from the other. They are
differences between two numbers this component was handed, not a formula —
there is no third way to compute what a saving is — and pushing them into
lib/finance.js would mean a function whose whole body is one minus sign.
```

<a id="n126"></a>

### n126 · `MIN_EXTRA`

```text
The slider's range, in dollars a month.

Zero to a thousand because that is the span where the answer is interesting.
Below zero is not a payment, and above a thousand the curve has flattened —
the months saved by the eleventh hundred dollars are a fraction of those
saved by the first, so a wider range would spend most of its travel on
differences too small to see.

Twenty-five dollar steps for the same reason a utilisation shows no decimal
places. Someone is choosing roughly how much they can find each month, not
specifying a figure to the dollar, and forty stops across the track is a
slider that answers to a nudge — where a thousand of them would make every
drag a small act of precision nobody asked for.
```

<a id="n127"></a>

### n127 · `DEFAULT_EXTRA`

```text
Where the slider starts.

Not zero, which is the tempting default because it is the honest baseline.
The trouble is that it is also the state in which this panel says nothing: at
zero the two simulations are the same simulation, the two lines lie exactly
on top of each other, and every "saved" figure reads $0.00 — a panel that
opens looking broken and has to be poked before it makes its point.

A hundred is a real amount of money and a plausible one to find, so the panel
arrives already answering the question it exists to ask. The slider's left
end is right there for anyone who wants the baseline on its own, and the
sentence under the figures says so when they get there.
```

<a id="n128"></a>

### n128 · `WITH_EXTRA`

```text
The two series. Named once here because three things have to agree on each —
the line, the legend swatch, and the tooltip row — and a legend whose colours
drifted from the chart is worse than no legend at all.

The tokens are the app's semantic accents, used for what they mean rather
than for how they look: the baseline is --debt because it is the debt left
alone, and the line with the extra payment on it is --progress because that
is this app's token for a balance coming down. Nothing here picks a colour.

They are handed to Recharts as `var(...)` strings, which reach the SVG as
stroke values and resolve against the cascade like any other token. The
alternative — reading computed styles in JavaScript to hand the library a
hex code — would take the one set of colours the stylesheet does not control
and freeze them at render time.
```

<a id="n129"></a>

### n129 · `toChartRows`

```text
The chart's rows: one per month, holding whichever series still has a
balance to report at that point.

The two runs are different lengths — that difference is the entire subject of
the panel — so the shorter series simply stops. `null` rather than 0 past the
end of a run, because 0 would draw the line flat along the axis for years
after the debt was paid, which is a picture of still being in debt at zero
dollars. A null is a gap, and Recharts ends the line at the last real point.

The month a run ends *on* is a real point: it is the zero. That is the moment
the whole chart is about, so both lines land on the axis rather than
stopping a month short of it.
```

<a id="n130"></a>

### n130 · `yearTicks`

```text
Ticks once a year, plus the last month.

Left to itself Recharts picks evenly spaced round numbers, which on a 47
month axis gives ticks at 0, 12, 23, 35, 46 — none of which is a number
anybody counts in. Years are how a payoff is actually discussed, and the
final month is the one the panel is about, so it is never left off.
```

<a id="n131"></a>

### n131 · `ChartTooltip`

```text
The tooltip, written out rather than configured through Recharts' props.

Its own tooltip is a white box with a grey border and a default sans stack —
three decisions taken by a library that has never seen this app's tokens.
Every one of them would have to be overridden by prop anyway, so it is less
code and less indirection to render the markup and let the stylesheet dress
it like everything else on the page.
```

<a id="n132"></a>

### n132 · `Figure`

```text
One figure and its label. Up to four of these make the row under the slider.

The label goes under the figure rather than over it. Someone scanning this
row is looking for the numbers; the words are there to say what a number is
once it has already caught the eye.
```

<a id="n133"></a>

### n133 · `const [extra, setExtra] = useState(DEFAU`

```text
Local state, not lifted and not persisted. Unlike the payoff strategy —
which is a standing preference about how the list is ordered, and is
remembered between visits — this is a question being asked in the moment.
Restoring yesterday's $325 on a later visit would present a number someone
tried out once as though it were a plan they had made.
```

<a id="n134"></a>

### n134 · `if (loading || error) return null;`

```text
The same three states the rest of the dashboard has, answered the way
PayoffStrategy answers them: silence. The list below has already said that
the cards are loading or that the request failed, and a payoff projection
for cards we do not have is not a thing to render a skeleton of.
```

<a id="n135"></a>

### n135 · `showBaseline`

```text
At the left end of the slider the two runs are identical, so the baseline
would be drawn directly underneath the other line — two colours fighting
over the same pixels, implying a difference that is not there. At zero
extra only one line is true, so only one is drawn, and the legend renames
the remaining one to match.
```

<a id="n136"></a>

### n136 · `<output>`

```text
<output> rather than a span, because that is what this is: a value
produced by a control. In the mono face like every other figure in
the app, and here it earns its keep twice over — the number
changes forty times during a drag, and a proportional face would
make the row twitch sideways on every step.
```

<a id="n137"></a>

### n137 · `<input>`

```text
A native range input, styled rather than rebuilt. It arrives with
keyboard support, the correct role, arrow-key and page-key stepping,
and its value announced on every change — all of which a div with a
drag handler would have to reimplement, and most of which it would
get wrong.

valueAsNumber rather than Number(value): the browser has already
parsed it, and a range input cannot hold a non-numeric string.
```

<a id="n138"></a>

### n138 · `<div>`

```text
The figures. The first two describe the run with the extra payment on
it; the second two are what it bought, which is why those carry the
progress colour and the first two do not — a payoff date is a fact
about a plan, not a gain.
```

<a id="n139"></a>

### n139 · `<div>`

```text
The height lives in the stylesheet, on this wrapper, so it is a
multiple of the spacing scale like every other dimension in the
app — hence height="100%" below rather than a pixel count written
into a component.
```

<a id="n140"></a>

### n140 · `accessibilityLayer={false}`

```text
Off, because what it adds here is a trap rather than a
feature. Recharts' accessibility layer puts tabindex="0" and
role="application" on the <svg> it draws: a keyboard user
reaches it as the last stop on the dashboard, lands on a
region with no accessible name, and — because role
application tells a screen reader to stop interpreting keys
and hand them to the app — finds that their normal reading
keys now do nothing, since nothing here listens for them.

Nothing is lost by removing it. Every figure the chart plots
is already on the page as text directly above it: the payoff
date, the interest paid, the interest saved and the months
saved, all from the same simulation. The chart is the shape
of that argument, not a second source for it, which is why
the tooltip is a pointer affordance and the numbers are not.
```

<a id="n141"></a>

### n141 · `<CartesianGrid>`

```text
Horizontal rules only. Vertical ones would divide the plot
into a grid of boxes and compete with the lines for it; the
question this chart answers is "how much is left", which is
read against the horizontal.
```

<a id="n142"></a>

### n142 · `isAnimationActive={false}`

```text
Animation off, and this is the one that matters: the chart
redraws on every step of a drag, and a tween per redraw
would leave the line permanently chasing the slider instead
of answering it.
```

<a id="src-components-payoffstrategy-css"></a>

## `src/components/PayoffStrategy.css`

<a id="n143"></a>

### n143 · `.payoff`

```text
The payoff order control: a two-option segmented toggle and the sentence
under it. Tokens only, same rule as every other stylesheet here.

Lighter than the panels it sits between, on purpose. The summary above and
the cards below are surfaces with borders because they hold content; this is
a control, and giving it the same treatment would make the page read as
three panels of equal weight instead of a number, a choice, and a list.
```

<a id="n144"></a>

### n144 · `.payoff__choice`

```text
<fieldset> arrives with a border, padding, and a margin from the browser's
stylesheet, none of which the reset in index.css touches — it zeroes margins
on the elements it lists, and this is not one of them.

min-inline-size is the non-obvious one. A fieldset's default min-width is
min-content rather than 0, which means it refuses to shrink below its widest
child and pushes the page wider than the screen on a narrow phone instead of
letting the options wrap.
```

<a id="n145"></a>

### n145 · `.payoff__legend`

```text
Set like the figure labels on a card and the headings in the summary: small,
uppercase, letterspaced, muted. It is the same kind of thing they are — a
name for what is underneath — and it should read as part of the same page
rather than as this component's own idea.

The margin rather than a flex gap because the fieldset is left as a block:
`display: flex` on a fieldset has a long history of rendering its legend
wrongly, and the layout gains nothing from it.
```

<a id="n146"></a>

### n146 · `.payoff__option`

```text
Both options the same width whatever their labels say. The basis is a
minimum rather than a target: below it the two wrap onto separate lines,
above it they share the row equally, so neither option is ever the bigger
button — which would read as a recommendation the control is not making.
```

<a id="n147"></a>

### n147 · `.payoff__input`

```text
The radio itself, present and focusable but not drawn. Not display: none and
not visibility: hidden — both remove an input from the accessibility tree and
from the tab order, which would leave this control unusable by keyboard while
looking exactly the same.

These are the technique's own constants rather than design values, the same
ones .command-center__settled uses for the opposite purpose: a 1px box is the
smallest that reliably stays in the tree, and clip-path takes it out of view
without taking it out of the document.
```

<a id="n148"></a>

### n148 · `.payoff__input:focus-visible + .payoff__pill`

```text
The focus ring, forwarded from the hidden input to the thing that is
actually on screen. The app-wide :focus-visible rule in index.css lands on
the input, and the input is a clipped 1px box, so without this a keyboard
user tabs onto this control and sees nothing at all.

From the token now, not copied. This file used to carry the literal values
and a note saying they should move to tokens.css as soon as a second
component needed the same forwarding — the range slider is that second
component, so they did.
```

<a id="n149"></a>

### n149 · `.payoff__input:checked + .payoff__pill`

```text
The selected option. Three things change at once — the surface lifts a step,
the hairline brightens, and the name goes from secondary to full strength —
because any one of them alone is a difference someone can miss on a dark
screen at a glance. None of them is a hue, so the state does not depend on
telling two colours apart, and the radio underneath is announcing it in words
regardless.
```

<a id="n150"></a>

### n150 · `.payoff__tradeoff`

```text
The tradeoff sentence. Secondary rather than muted: it is the only
explanation on the screen and someone reading this control for the first
time needs it, which is a different job from the glosses above — those are
reminders for someone who has already read this once.
```

<a id="n151"></a>

### n151 · `max-width: calc(var(--space-9) * 5);`

```text
The line stops before the full width of the dashboard column. A sentence
running the whole way across a wide screen is measurably harder to read
back to the start of; this is roughly the 60-odd characters that is
comfortable.
```

<a id="src-components-payoffstrategy-jsx"></a>

## `src/components/PayoffStrategy.jsx`

<a id="n152"></a>

### n152 · file overview

```text
The payoff order control, between the summary and the list.

It sits there because it is neither: the panel above says what the debt
costs, the list below is the debt, and this is the one decision on the
screen — which of them to pay first. Putting it above the summary would make
a sorting preference the first thing on a page whose first thing is a
number; putting it inside the list header would make it look like a filter.

Radios, not buttons

Two <input type="radio"> in a <fieldset> with a <legend>, styled to look
like a segmented control. The markup is doing work that would otherwise have
to be rebuilt by hand: the group is announced with its legend, the selected
option is announced as selected, arrow keys move between the two, and the
pair takes one tab stop rather than two. A pair of <button>s would look
identical and would say nothing about being a choice — the state would live
only in a class name, which is to say only for people who can see it.

The inputs themselves are hidden and their labels carry the styling. That is
a visual technique, not a semantic one: the radios are still there, still
focusable, still what the browser and any assistive technology are reading.
See the note in PayoffStrategy.css on where the focus ring goes, which is
the one thing this technique breaks if you let it.
```

<a id="n153"></a>

### n153 · `OPTIONS`

```text
The two options, in the order they are offered. Avalanche first because it
is the default and the cheaper one; a control whose first option is not its
default reads as though something has already been changed.

The gloss under each name is what the sort actually does. "Avalanche" and
"Snowball" are the names these methods have, not descriptions of them —
nobody arrives knowing which one is which, and a control that requires you
to already know the jargon to use it is a control for people who do not need
it.
```

<a id="n154"></a>

### n154 · `if (loading || error || cards.length < R`

```text
Nothing to order, or nothing to order yet. The list below already says
which of those it is — it is loading, it failed, or it is empty with an
invitation — and a sort control floating above any of those three messages
would be offering to arrange something that is not there.

The same silence covers a single card: see RANKABLE_MINIMUM in
lib/payoff.js for why one card has no payoff order.
```

<a id="n155"></a>

### n155 · `<input>`

```text
Controlled: `checked` comes from the strategy the page is
holding, so the radio and the order of the list below it are
the same fact rather than two that have to be kept in step.
onChange fires only for the option being turned on, which is
why there is nothing here handling the one being turned
off.
```

<a id="n156"></a>

### n156 · `<p>`

```text
One sentence, and it does not change with the selection.

The temptation is to explain the chosen option — which would mean
telling someone who picked snowball that they are paying more, every
time they look at their own dashboard. The tradeoff is what is worth
saying, and it is worth saying once: both orders pay the debt off,
neither is a mistake, and the difference between them is a real one
about which kind of progress keeps a person going.

Written the way it would be said out loud. No "total interest paid",
no "psychological", no numbers — someone reading this has already
seen the biggest number they are going to see today, directly
above.
```

<a id="src-components-protectedroute-jsx"></a>

## `src/components/ProtectedRoute.jsx`

<a id="n157"></a>

### n157 · `ProtectedRoute`

```text
A gate around any route that requires a signed-in user.

The question "is this person signed in?" has three answers, not two, and this
component exists almost entirely because the third one is easy to forget:

  loading      We do not know yet. The Supabase client is still reading the
               session back out of localStorage — see the long note in
               AuthContext.jsx. Every page load and every refresh starts here.
  signed in    A session exists. Render the page.
  signed out   Loading has finished and there is no session. Go to /login.

Why loading renders nothing instead of redirecting

While loading, `session` is null — exactly what it is for a signed-out
visitor. The two states are indistinguishable by value, and only `loading`
tells them apart.

Treat loading as signed-out and the bug is immediate and total: someone who
is genuinely signed in refreshes /dashboard, this component runs on the first
render (before the session has been read back from localStorage), sees null,
and redirects. The redirect always wins that race, because it happens
synchronously on the first render while the restore is still in flight. The
session then arrives a moment later — to a component that has already been
navigated away from. The user is sitting on the login page, still holding
perfectly valid tokens, wondering why the app keeps forgetting them.

Waiting costs a frame or two. Getting it wrong makes the app unusable on
refresh, so the wait is not a trade-off; it is just correct.

Why null and not a spinner

The restore is normally a few milliseconds — a synchronous localStorage read
with no network involved unless the access token has aged out. A spinner
that appears and vanishes within one or two frames is a flash of noise, and
reads as jank rather than as progress. If this ever gets genuinely slow (a
cold token refresh over a bad connection), this is the line where a real
loading state belongs.
```

<a id="n158"></a>

### n158 · `if (!session) return <Navigate to="/logi`

```text
Settled, and nobody is signed in.

`replace` swaps the protected URL out of the history stack instead of
pushing /login on top of it. Without it, pressing Back from the login page
returns to /dashboard, which redirects straight back to /login — the Back
button looks broken because it is caught in a two-entry loop.
```

<a id="src-components-siteheader-css"></a>

## `src/components/SiteHeader.css`

<a id="n159"></a>

### n159 · `.site-header`

```text
The app's persistent header. Tokens only, same rule as every other stylesheet
here — anything not literally on the scale is written as a multiple of a
token so it moves when the scale does.

Deliberately the lightest surface in the app: no background of its own, one
hairline along the bottom. A header is a frame, and a framed page whose frame
is a filled bar has spent contrast on the one region that never carries
content. The rule alone is enough to say where the page starts.
```

<a id="n160"></a>

### n160 · `border-bottom: var(--border-width) solid`

```text
Not sticky. The dashboard is a reading column — a figure, a choice, a list,
a chart — and a bar pinned over the top of it would take a fixed slice of a
320px-tall phone viewport for the whole scroll in exchange for a log-out
button nobody is reaching for mid-scroll. It scrolls away like everything
else and is one flick from the top.
```

<a id="n161"></a>

### n161 · `height: var(--space-5);`

```text
The export is a 960x960 square with the wordmark floating in a lot of
transparent air, so scaling it by height alone would draw a 24px-tall box
with about 10px of letterforms in the middle of it. Cropping to a wide
window with object-fit trims the air away, exactly as the landing page
does with the same asset — the difference is only which dimension is
driving. Here the height is fixed to the row and the aspect ratio gives the
width; there the width is fixed to the column and the ratio gives the
height. Same crop, same mark, two contexts.
```

<a id="n162"></a>

### n162 · `min-width: 0;`

```text
Truncated rather than wrapped. An address has no break points of its own,
so wrapping it splits a single unbroken string across two lines and doubles
the header's height on exactly the screens with the least of it to spare.
One line, cut with an ellipsis, with the whole address on the title
attribute in the JSX for anyone who needs it.
```

<a id="n163"></a>

### n163 · `.site-header__sign-out`

```text
.button .button--secondary from styles/controls.css: signing out is an exit,
never the thing a page is encouraging you to do, so it takes the quiet
outlined pill rather than the accent fill.

The one thing it adds is refusing to shrink. It shares the row with an email
address that can be arbitrarily long, and a flex item's default is to give up
width before its neighbour does — which would compress the button rather than
truncating the text, exactly backwards.
```

<a id="n164"></a>

### n164 · `@media (max-width: 25rem) {`

```text
At 320-400px the row has a wordmark, an address and a button to fit into
roughly 290px of usable width. The address gives up first — truncated to a
few characters it is no longer answering the question it is there for, and
the two controls beside it are. It comes back the moment there is room.

See tokens.css for why this one breakpoint is a raw length.
```

<a id="src-components-siteheader-jsx"></a>

## `src/components/SiteHeader.jsx`

<a id="n165"></a>

### n165 · `SiteHeader`

```text
The app's one persistent header. Rendered by App.jsx above the router, so it
is the same element across every navigation rather than a strip each page
draws for itself — which is what makes it a frame around the app instead of
a component four pages happen to agree on.

Why the landing page is the exception

"/" is a full-screen hero whose entire content is the wordmark, a tagline and
two buttons. A header above it would put the same mark on the screen twice,
at two sizes, a few hundred pixels apart — which reads as a mistake rather
than as branding. The header carries navigation for people who are inside the
app; the landing page is the thing they are outside of.

Signed in and signed out

Signed out, this is a wordmark and nothing else: a way back to the start from
the login form, the signup form, or a 404. There are no navigation links to
add, because there is nowhere else to go — offering "Log in" here would put a
second copy of the button the page below is already showing.

Signed in, it grows the two things that had nowhere else to live: who you are
signed in as, and the way out. Both used to sit at the bottom of the
dashboard, which meant the only route to signing out was to scroll past every
card you own to reach it.
```

<a id="n166"></a>

### n166 · `}`

```text
No navigate() on success, on purpose. Signing out clears the session, the
listener in AuthContext sets it to null, ProtectedRoute re-renders and
sends us to /login on its own. Adding a redirect here would be a second
route to the same outcome — one that would then need updating in step
with the first.
```

<a id="n167"></a>

### n167 · `<Link>`

```text
Home for a signed-out visitor is the landing page; for a signed-in
one it is the dashboard, because the landing page has nothing on it
they have not already got past. One link either way — a wordmark
that goes somewhere different depending on who is looking is still
one control, and it is the one every app puts in this corner.
```

<a id="n168"></a>

### n168 · `<p>`

```text
The address is a label for the log-out button beside it, not a
thing to read: it answers "which account is this" at a glance
and is otherwise the quietest text on the screen. Long addresses
truncate rather than wrap — see the note in the stylesheet — and
the title attribute keeps the whole of it reachable.
```

<a id="n169"></a>

### n169 · `{error && (`

```text
Below the bar rather than inside it, so a failed sign-out does not
reshuffle the header's one row while someone is reading it. role=alert
because nothing else on the page will have changed — the button they
pressed is simply enabled again, and without the announcement a screen
reader user is left with a control that appears to have done
nothing.
```

<a id="src-hooks-useauth-js"></a>

## `src/hooks/useAuth.js`

<a id="n170"></a>

### n170 · `useAuth`

```text
The only supported way to read the auth context. Every component goes through
this hook rather than calling useContext(AuthContext) itself, which keeps the
guard below on every single read instead of on the ones someone remembered.

It lives in its own module, apart from the provider it reads, for Fast
Refresh — see the note in context/authContext.js for the full reasoning and
how the three modules divide up.

The guard turns a confusing downstream failure — "cannot read properties of
null (reading 'loading')", thrown from whichever component happened to call
this first, which is rarely the one that is actually wrong — into a sentence
naming the real mistake: something is rendering outside the provider.
```

<a id="src-hooks-usecards-js"></a>

## `src/hooks/useCards.js`

<a id="n171"></a>

### n171 · `useCards`

```text
The signed-in user's cards: the request, the three states it can be in
before it is a list, and the three writes that change it.

Why this is a hook rather than state inside CardList

It was state inside CardList until the dashboard grew a second thing that
needs the same rows. The bleed meter and the utilisation bar are computed
from every card at once, and they sit above the list rather than inside it,
so the list can no longer be the only component that knows what the cards
are.

The two obvious ways out are both wrong. Having the summary fetch its own
copy would mean two requests for the same rows on every dashboard load, two
loading states that can disagree, and — worse — a stale total sitting above
a list that has already been edited, because adding a card would update one
copy and not the other. Passing the summary a prop out of CardList would put
the section that renders the list in charge of data for a section rendered
above it, which is the same coupling with a longer name.

So the fetch moves up to the page that owns both, and lives here rather than
in Dashboard.jsx so that the page stays a layout and this stays testable
without one.

Loading, error, empty

Four states, not one, and the distinction is the same one ProtectedRoute
draws between "don't know yet" and "nobody":

  loading   The request is in flight. We do not know what is there yet.
  error     The request failed. We still do not know what is there.
  empty     The request succeeded and the answer is "no cards".
  list      The request succeeded and there are cards.

`cards.length === 0` cannot tell them apart — it is true before the answer
arrives, true after a failure, and true for a genuinely empty account, which
call for a wait, a retry, and an invitation respectively. That is why
`loading` and `error` are state rather than something inferred, and it is
why this hook returns all three.

It matters twice over now. The summary above the list must not total an
empty array into a confident $0.00 a month while the real cards are still in
flight — a zero bleed is the best possible news, and showing it to someone
who is about to be shown four figures instead is the one mistake this screen
cannot afford to make.
```

<a id="n172"></a>

### n172 · `retry`

```text
The retry, and the reason `loading` is moved back to true here rather than
at the top of the effect below. Setting state synchronously inside an
effect makes React render, run the effect, and render again — a cascade
the linter rightly objects to. Pressing the button is the event that
starts a load, so it is the button that puts the section back into its
loading state; the effect is then purely the request.
```

<a id="n173"></a>

### n173 · `create`

```text
The three write paths. Each resolves to an error sentence for the
component that asked, or null if it worked — the form and the card row own
showing that message, since it belongs next to the thing that failed
rather than at the top of the section.

On success the local list is updated from the row the database returned,
instead of re-fetching. The response is the stored row, so the list is
already what a re-fetch would produce, and refetching would mean a second
round trip and a flash of the loading state over a list that is on screen
and correct. The summary recomputes from the same array, so the totals
above move in the same render as the row below.

useCallback on all four so that the object handed to the page is stable
across renders — the count-up in the meter restarts whenever its target
changes, and a handler identity changing on every render is the kind of
thing that quietly turns into a re-run of everything downstream.
```

<a id="src-hooks-usecountup-js"></a>

## `src/hooks/useCountUp.js`

<a id="n174"></a>

### n174 · `FALLBACK_DURATION_MS`

```text
The count-up behind the dashboard's bleed meter, and the only animation in
the app.

Everything else that moves here is a transition — a hover changing colour, a
border lighting up on focus — which is the interface acknowledging that you
touched it. This is different in kind: nobody touched anything. The number
climbs because the climb is part of what the number says. A monthly interest
figure that is simply present reads as a fact about an account; the same
figure counting up from nothing reads as money accumulating, which is what
it is. That is the whole justification for it, and it is why there is not a
second one anywhere in the app.

Why the timing is read out of CSS

The duration and the curve are tokens — --dur-count and --ease — and this
file reads them back out of the cascade rather than restating them as
JavaScript constants.

The alternative is one line shorter and quietly wrong. Writing 1200 and
[0.2, 0.8, 0.2, 1] here would create a second definition of two values that
already exist in styles/tokens.css, in a file nobody editing the motion
scale would think to open. The count would then keep its old curve while
every transition in the app moved to a new one, and the app would stop
feeling like one object — which is precisely the failure the token system
exists to prevent.

Reading them at run time costs one getComputedStyle call per animation, once
per mount, which is nothing next to the frames that follow it.

Reduced motion

The global rule in tokens.css collapses CSS animations and transitions to
~0ms under prefers-reduced-motion: reduce, but it cannot reach an animation
JavaScript is driving frame by frame — requestAnimationFrame does not
consult a media query. So this asks directly, and when the answer is yes it
sets the final value once and never schedules a frame at all.

Not a faster count, and not a shorter one: no count. The setting is not a
preference for less movement, it is a request for none, and for someone with
a vestibular disorder a 200ms sprint through the same digits is the same
problem in less time.
```

<a id="n175"></a>

### n175 · `FALLBACK_DURATION_MS`

```text
Used only when the tokens cannot be read — a test environment with no
stylesheet attached, or a browser that hands back an empty string for a
custom property mid-load. These are a safety net for an unstyled page, not a
second home for the values: styles/tokens.css is where they are decided, and
if these ever disagree with it, these are the ones that are wrong.
```

<a id="n176"></a>

### n176 · `CUBIC_BEZIER`

```text
cubic-bezier(x1, y1, x2, y2), with whitespace and signs allowed where CSS
allows them. Anything else — a keyword like `ease-out`, a `linear()` curve,
a steps() function — simply does not match, and the fallback is used. A
partial parse would be worse than no parse.
```

<a id="n177"></a>

### n177 · `NEWTON_STEPS`

```text
Newton–Raphson converges on this curve in a handful of steps; eight is well
past the point where another one changes a pixel. The epsilon guards the
division below — a flat stretch of the curve has a slope near zero, and
dividing by it would throw the estimate off to infinity in a single step.
```

<a id="n178"></a>

### n178 · `readDuration`

```text
--dur-count as a number of milliseconds.

CSS time values come in two units and both are legal in a token, so a bare
parseFloat would read "1.2s" as 1.2ms and finish the animation before the
first frame. Checking for the seconds unit is cheaper than being wrong by a
factor of a thousand.
```

<a id="n179"></a>

### n179 · `axis`

```text
One axis of a cubic Bézier whose first and last control points are pinned to
0 and 1 — which is what a CSS easing curve is, so only the two middle
control points vary. This is the polynomial form of the curve, expanded so
each evaluation is three multiplications rather than a recursive
interpolation.
```

<a id="n180"></a>

### n180 · `toEasing`

```text
A CSS easing curve as a function from elapsed fraction to eased fraction.

The curve is parametric: both x and y are functions of a parameter t that is
not itself time. So the eased value at 40% of the duration is not axis(y, 0.4)
— it is the curve's y at whichever t makes its x equal 0.4, and finding that
t means solving a cubic. Newton–Raphson does it: start with t = x, which is
already close for the shallow curves CSS easing uses, and step toward the
root a few times.

Skipping the solve and using axis(y1, y2, x) directly is a common shortcut
and it visibly changes the motion — most of the character of a curve like
cubic-bezier(0.2, 0.8, 0.2, 1) lives in how unevenly x advances.
```

<a id="n181"></a>

### n181 · `useCountUp`

```text
Counts a number up from zero and writes it into an element. Returns the ref
to put on that element.

Why this writes to the DOM instead of returning a value

The obvious shape for this hook is to hold the current figure in state and
return it, letting the component re-render each frame. That works, and it is
wrong twice over.

It re-renders the entire summary — heading, utilisation bar, threshold mark,
the sentence underneath — around seventy times to change one string, when
nothing but that string is different. React is fast enough to get away with
it here, which is exactly why it is the kind of thing that gets copied into
a place where it is not.

And it puts a setState in an effect body on every frame, which React now
warns about by name: an effect that immediately sets state is a render that
causes another render. The rule is pointing at something real. A count-up is
not state the application has — no other component can ask what the number
currently is, nothing branches on it, and it is discarded the moment it
settles. It is a visual effect on one text node, so it is applied to that
text node.

`format` turns the running number into the string to display, and must be a
stable function — the module-level formatters in lib/format.js are, which is
what this is built for. A formatter defined inside a component body would be
a new identity on every render and would restart the count each time.

Why a layout effect

The element renders empty and is filled in here. useLayoutEffect runs after
the DOM is updated but before the browser paints, so the first frame a
person sees already has the starting figure in it. A plain useEffect runs
after paint, which would show an empty gap for one frame and then the
number — a flicker at exactly the moment the panel appears.

It matters more under reduced motion, where this hook writes the final total
once and stops. That has to happen before paint, or the accommodation for
people who asked not to see movement would itself be a flash of change.
```

<a id="n182"></a>

### n182 · `if (target === null || !Number.isFinite(`

```text
Nothing to count toward. The bleed total is null while the cards are
loading and null again if they cannot be totalled (see lib/finance.js),
and the caller renders something else entirely in both cases — but the
formatter is still asked, so the element is never left holding a stale
figure from a previous target.
```

<a id="n183"></a>

### n183 · `if (prefersReducedMotion() || document.h`

```text
Two ways to arrive at "show the total, do not count to it".

The first is the accommodation: someone has asked their system not to
animate things. Not a faster count and not a shorter one — no count. The
setting is a request for none, and a 200ms sprint through the same
digits is the same problem in less time.

The second is a background tab, and it is a correctness guard rather
than a nicety. Browsers pause requestAnimationFrame in a hidden
document, so a count started there would write $0.00 and then stop, for
as long as the tab stays in the background. A stalled count-up is not a
missing animation; it is the app's largest, most prominent figure
stating that this person's debt costs them nothing. Whatever else this
screen does, it must never do that, so a document that cannot animate
gets the number instead.
```

<a id="n184"></a>

### n184 · `if (startedAt === null) startedAt = now;`

```text
The first callback's timestamp is the start, rather than a
performance.now() taken when the effect ran. Between those two moments
sits however long the browser took to reach the next frame, and
counting that as elapsed time makes the animation start partway
through — visibly, on a slow first paint, which is exactly when this
runs.
```

<a id="n185"></a>

### n185 · `node.textContent = format(target);`

```text
The target itself on the last frame, not target * ease(1). They agree
to within floating-point noise, and this is a dollar figure sitting
next to other dollar figures derived from the same total — "to within
noise" is not close enough when a cent of disagreement is visible.
```

<a id="src-hooks-usedemocards-js"></a>

## `src/hooks/useDemoCards.js`

<a id="n186"></a>

### n186 · `useDemoCards`

```text
The demo's cards: the same shape useCards() returns, held in memory instead
of in Supabase. Edits work so the demo can be tried, not just looked at, but
nothing leaves the tab and a reload starts from the sample set again.

The writes are async and resolve to null (no error) to match useCards, whose
callers await them and treat a string as an error to show.
```

<a id="src-hooks-usepayoffstrategy-js"></a>

## `src/hooks/usePayoffStrategy.js`

<a id="n187"></a>

### n187 · `STORAGE_KEY`

```text
The selected payoff strategy, remembered between visits.

Why localStorage and not a column

Because the choice is a preference about how a list is sorted, not a fact
about someone's debt. Nothing in the database changes when it flips, no
figure on the dashboard moves, and no other device needs to be told. A
credit_cards row is a record of money owed; a sort order is a view setting,
and giving it a table would mean a migration, an RLS policy, a request on
every dashboard load, and a loading state for a radio button.

The cost of that decision is honest and small: the choice does not follow
anyone to a second browser, and clearing site data forgets it. Both are
acceptable for a preference whose worst failure is one extra click. If it
ever needs to be per-account, this hook is the one place that would change.

Why every access is wrapped

localStorage throws rather than returning null in more situations than it
looks: Safari's private mode has historically thrown on write, an iframe
with third-party storage blocked throws on read, and a browser configured to
refuse site data throws on both. An unhandled throw in a lazy state
initialiser takes down the render, which would mean a dashboard that shows
nothing because it could not remember which of two sorts you preferred.

So both accesses fall back rather than fail. The strategy is state either
way — the app works perfectly with a preference that resets on reload, and
that is exactly what someone with storage disabled gets.
```

<a id="n188"></a>

### n188 · `const [strategy, setStrategy] = useState`

```text
A function, not a value: passed this way React calls it once, on the first
render, instead of hitting localStorage on every render and discarding the
result. A synchronous read is fast, but it is not free, and the list below
it re-renders on every card edit.
```

<a id="n189"></a>

### n189 · `choose`

```text
The write happens here rather than in an effect watching `strategy`. An
effect would also fire on mount, storing the value that was just read back
out of storage, and it would make the persistence a consequence of the
state changing rather than of the person choosing — which is what it
actually is.
```

<a id="n190"></a>

### n190 · `return [strategy, choose];`

```text
A tuple, in the shape of useState, because that is what this is: state and
the one way to set it. hooks/useCards.js returns an object because it
returns seven unrelated things and the names are load-bearing at the call
site; two things in a fixed order are not helped by being named twice.
```

<a id="src-lib-autherrors-js"></a>

## `src/lib/authErrors.js`

<a id="n191"></a>

### n191 · `MESSAGES`

```text
Translates Supabase auth errors into sentences meant for a person.

The strings Supabase returns are written for developers: "Invalid login
credentials", "AuthApiError: User already registered", "Failed to fetch".
They describe an API, not a situation; they are not phrased for someone who
has just mistyped a password; and their exact wording changes between
releases, so any UI that renders them directly is quietly coupled to the
vendor's changelog. Nothing from the server is ever put on screen — every
error passes through here first.

Matching is done on `error.code`, not on the message. Codes are a documented,
stable part of the API; the human-readable text beside them is not. An
The codes below marked as confirmed were observed coming back from this
project's own auth server; the rest are documented codes kept as a safety net
for paths that are harder to trigger by hand (a rate limit, a disabled
sign-up). An unrecognised code falls through to a deliberately vague,
blameless sentence:
if we did not anticipate the failure it is far more likely to be our problem
than the user's, and guessing out loud ("your account may be locked") would
be worse than admitting nothing useful is known.
```

<a id="n192"></a>

### n192 · `validation_failed: "Enter a valid email `

```text
Input the server rejected before doing any work.

The two empty-form cases produce different codes, which is worth knowing
because neither message is guessable from the code name. Submitting the
sign-in form empty is "validation_failed" ("missing email or phone");
submitting the sign-up form empty is read as an attempt at an anonymous
sign-in — an unrelated Supabase feature, switched off for this project —
and comes back as "anonymous_provider_disabled". From the user's side both
are simply an empty form.
```

<a id="n193"></a>

### n193 · `if (`

```text
Network failures never carry a code, because the request never reached
Supabase to be given one. Worth separating from UNKNOWN: "check your
connection" is something the user can actually act on, whereas "try again"
is all we can offer when the server itself misbehaved.
```

<a id="src-lib-carderrors-js"></a>

## `src/lib/cardErrors.js`

<a id="n194"></a>

### n194 · `MESSAGES`

```text
Translates errors from the credit_cards table into sentences meant for a
person. The companion to authErrors.js, and deliberately the same shape: one
lookup keyed on a stable code, a named case for network failures, and a
blameless fallback for everything we did not anticipate.

It is a separate module from cards.js for the same reason describeAuthError
lives apart from the auth actions that call it: what the app *does* and how
it *speaks* are two different concerns, and keeping the sentences in one file
means they can be read — and rewritten — as a group, without hunting through
query code for them.

What the codes are

These are not auth codes. A failed query comes back with either a Postgres
SQLSTATE — a five-character code fixed by the SQL standard and by Postgres,
far more stable than anything else in this stack — or a PGRSTxxx code from
PostgREST, the HTTP layer Supabase puts in front of the database. Both are
documented and both survive version bumps; the English message beside them is
neither. So, as in authErrors.js, matching is on the code and the server's
own message is never rendered.

Why a check violation should be rare

The form validates the same rules the table's CHECK constraints enforce, so
in normal use 23514 never reaches a user. It is kept because the two are
separate pieces of code that can drift, and because the constraints — not the
form — are what actually guarantee the data. If this message ever appears in
front of someone, the honest reading is that the form let through something
the database refused, which is a bug on our side; the sentence says what was
rejected without pretending to know which field caused it.
```

<a id="n195"></a>

### n195 · `23514:`

```text
A CHECK constraint said no: a negative balance, a limit at or below zero,
an APR outside 0–99.999. All four constraints share this one code, and the
constraint name is only available in the message text we have already
decided not to read, so the sentence names the fields rather than the field.
```

<a id="n196"></a>

### n196 · `23502: "Something went wrong saving that`

```text
NOT NULL violation. Kept as a backstop rather than as an expected case:
the obvious way to produce one is an insert with no session, where user_id
defaults to a null auth.uid() — but that request is stopped by row-level
security first and arrives as 42501 below (checked against this project's
own database, not assumed). Nothing else in the payload is nullable, so if
this ever does fire, "try again" is genuinely all we know.
```

<a id="n197"></a>

### n197 · `42501: "Your session has expired. Log in`

```text
Row-level security refused the statement outright, which in this app means
one thing: the request carried no usable session. Since the client never
sends a user_id, the only way to fail `with check (auth.uid() = user_id)`
is for auth.uid() to be null — and an update or delete aimed at someone
else's row does not land here at all, because the USING clause filters it
out and it comes back as PGRST116 instead.

So this is worded as the expired session it is, rather than as an
accusation of trying to reach someone else's data.
```

<a id="n198"></a>

### n198 · `PGRST116: "That card isn't there any mor`

```text
PostgREST: the request expected exactly one row and found none. On an
update or a delete that means the card is gone — deleted here in another
tab, or never ours to begin with, which row-level security makes look
identical and should: either way there is nothing to act on.
```

<a id="src-lib-cardrow-js"></a>

## `src/lib/cardRow.js`

<a id="n199"></a>

### n199 · file overview

```text
The one definition of what a card row looks like on its way into storage.

Split out of lib/cards.js so that the demo, which keeps its cards in memory
instead of in Supabase, normalises an edited card exactly the way the real
write path does. It imports nothing, which is also what lets it be tested
without a Supabase client.
```

<a id="n200"></a>

### n200 · `toRow`

```text
Builds the row payload from a caller's fields, one property at a time.

The explicit copy is the point. Spreading the caller's object straight into
the request would let anything it happens to be carrying — a user_id, an id,
a leftover form key like `confirmDelete` — travel to the database, where an
unknown column is an error and a known one is worse. Listing the fields means
only these fields can ever be written.

Text is trimmed, and an empty issuer becomes null rather than "". The column
is nullable precisely so "no issuer recorded" has a representation; an empty
string would be a second way to say the same thing, and every reader would
then have to handle both. due_date is nulled the same way, for the same
reason — and because Postgres rejects "" as a date outright, so the empty
string is not merely redundant here, it is an error waiting to be sent.

The numeric fields are passed through as given. Callers validate before they
get here (see components/CardForm.jsx); coercing in this layer would turn a
blank field into a confident 0, which is a far worse outcome than the error a
blank field earns.
```

<a id="src-lib-cards-js"></a>

## `src/lib/cards.js`

<a id="n201"></a>

### n201 · file overview

```text
Every read and write of the credit_cards table.

Components never call supabase.from("credit_cards") themselves. They call the
four functions below, which is what keeps the column list, the ordering, the
shape of the payload, and the error handling in one place instead of spread
across whichever screens happen to touch cards.

The return shape

Each function resolves to an object holding the data and an `error` that is
either null or a sentence already safe to put on screen. The raw PostgrestError
stops here and never reaches a component — the same contract the auth actions
in AuthContext.jsx keep, for the same reason (see lib/authErrors.js).

Nothing throws. A caller writes:

  const { cards, error } = await listCards();

and handles both outcomes with an `if`, rather than wrapping every call in a
try/catch and hoping the thing it caught has a `.message` worth showing.

Where user_id comes from, and why it is not in this file

It is filled in by the database. The column carries `default auth.uid()`, so
Postgres reads the user id out of the JWT that PostgREST attaches to the
request and writes it itself. There is no user_id in any payload below, and
no import of the session here.

This is worth doing rather than reading session.user.id and sending it along,
even though the insert policy — `with check (auth.uid() = user_id)` — would
reject a mismatched id anyway. Two reasons:

  The client stops being able to express the wrong thing. A user_id sent from
  the browser is a value the browser chose, which means every insert path has
  to be checked for having chosen it correctly, and a refactor that reads the
  id from a stale closure produces a request the server is right to reject and
  the user has no way to understand. A value the client cannot send is a value
  that cannot be wrong.

  Ownership ends up defined once. auth.uid() is already what all four RLS
  policies compare against; making it the default means the value written and
  the value checked come from the same function call on the same request,
  rather than from two places that have to agree.

The failure mode is the good one. With no valid session auth.uid() is null,
the insert policy's `auth.uid() = user_id` evaluates to null rather than
true, and the row is refused (42501, mapped to "your session has expired")
instead of being quietly stored owned by nobody. The NOT NULL on the column
is a second line behind that, never reached in practice.

Units

balance, credit_limit and min_due are dollar amounts. apr_pct is a percent
written the way it is spoken: 24.99 means 24.99%. Nothing in this file, or in
anything that reads from it, divides that by 100 — see lib/format.js.
```

<a id="n202"></a>

### n202 · `COLUMNS`

```text
The columns any card-shaped result carries. Named explicitly rather than
select("*") so that adding a column to the table doesn't silently change what
every screen receives, and so the payload stays as small as the UI needs.

user_id is left out on purpose: row-level security means every row that comes
back is already this user's, so returning the id would be shipping a fact the
client has no use for.
```

<a id="n203"></a>

### n203 · `listCards`

```text
Every card belonging to the signed-in user.

There is no user_id filter in the query, and that is not an oversight: the
select policy adds `auth.uid() = user_id` to the statement inside Postgres,
so the filter exists — it is just enforced somewhere the browser cannot
remove it. A .eq("user_id", …) here would be a second copy of the same rule,
in the one place where it guarantees nothing.

Newest first, so a card just added appears at the top of the list next to the
form that created it rather than below however many rows already exist.
```

<a id="n204"></a>

### n204 · `createCard`

```text
Adds a card. See the note above on user_id: it is absent here on purpose.

The insert selects the row back because the database fills in more than it
was sent — the id, created_at, and user_id — and returning the stored row
lets the caller add it to a list without re-fetching or guessing at values it
does not have.
```

<a id="n205"></a>

### n205 · `updateCard`

```text
Edits one card.

Same reasoning as the list: no user_id in the payload and no user_id in the
filter. The update policy restricts the statement to rows this user owns, so
an id belonging to someone else matches nothing — and because a Postgres
UPDATE policy with no WITH CHECK clause reuses its USING expression for the
new row as well, a request cannot hand a card to another user either.

Matching nothing is reported rather than passed over. Without .single() an
update that touched no rows resolves successfully with an empty array, and
the screen would show a save that never happened; .single() turns that into
PGRST116, which describeCardError renders as "that card isn't there any more".
```

<a id="n206"></a>

### n206 · `deleteCard`

```text
Removes one card, permanently.

The trailing select is doing the same job it does on update. A delete that
matches no row — already gone, or never this user's — is not an error in SQL;
it simply affects zero rows and returns 200. Asking for the deleted row back
with .single() is what separates "removed it" from "there was nothing there",
so the UI can say which happened instead of reporting success either way.
```

<a id="src-lib-demo-js"></a>

## `src/lib/demo.js`

<a id="n207"></a>

### n207 · `dueIn`

```text
Sample cards for the demo at /demo, which runs the real dashboard with no
account and no Supabase calls. Nothing here is a real person's data.

The four cards are chosen so every part of the dashboard has something to
show, and demo.test.js holds them to that:

  - overall utilization above the 30% line, so the meter shows a warning
  - one card whose interest exceeds its minimum ("Balance growing" badge)
  - APRs and balances that sort differently under avalanche and snowball
  - minimums that clear the debt, so the simulator has a line to compare

Issuer names are invented, so the demo doesn't imply anything about a real
bank's products or rates.
```

<a id="n208"></a>

### n208 · `dueIn`

```text
A calendar date `days` from `today`, as the "YYYY-MM-DD" a date column holds.
Relative rather than fixed, so the demo's due dates never sit in the past.
Calendar arithmetic, not days × 24h: across a DST change a 24-hour step from
local midnight lands at 23:00 the day before.
```

<a id="src-lib-finance-js"></a>

## `src/lib/finance.js`

<a id="n209"></a>

### n209 · `PERCENT_PER_WHOLE`

```text
The arithmetic of carrying a balance. Numbers in, numbers out.

Nothing here imports React, Supabase, or a formatter, and nothing here
returns a string. Every function takes a card row (or a list of them) and
returns a number, a boolean, or null. That constraint is the point of the
file rather than a stylistic preference:

  The sums are testable without a browser. A function that reads state or
  builds JSX can only be checked by rendering something; a function that
  maps numbers to numbers can be checked by calling it.

  There is one copy of each formula. The monthly interest on a card is
  computed in exactly one place, so the figure in the bleed meter and the
  figure behind a card's warning badge cannot disagree — they are the same
  call. Arithmetic written inline in a component is arithmetic that will be
  written again, slightly differently, in the next component that needs it.

  Presentation stays out of the numbers. These functions do not decide that
  an unknown utilisation shows as an em dash or that a zero total should be
  hidden behind an invitation; they say "null" and let the screen decide.
  See lib/format.js for the other half of that split.

Units, and the one division by 100

The columns are dollars — balance, credit_limit, min_due — except apr_pct,
which is a percent written the way it is spoken: 24.99 means 24.99%. That is
the representation everywhere in this codebase, from the column through
lib/cards.js to the field in the form.

Interest, though, has to be computed from the fraction. The conversion
happens once, in monthlyInterest below, and nowhere else — not in a
component, not in the formatter (lib/format.js formats 24.99 as "24.99%"
with no arithmetic at all, and formats a ratio with style:"percent", which
takes the fraction form as given). One conversion means one place where the
two representations meet, instead of every screen having to know which of
the two it is holding.

Why every function can return null

Division is the reason. balance / credit_limit is a fine formula right up
until the limit is 0, at which point JavaScript hands back Infinity, or NaN
if the balance is 0 too — and both of those propagate. Infinity survives a
sum, formats as "$∞", and compares as greater than any threshold, so a
single bad row turns into a page of confident nonsense. NaN is quieter and
worse: it fails every comparison, so `utilisation > 0.3` is false for it and
a card silently reads as healthy.

So no division here runs without first checking its denominator, and every
function that cannot answer returns null. null is not a number, does not
survive arithmetic unnoticed, and is the one value a caller cannot mistake
for a result.

The column constraints in docs/schema.sql make most of this unreachable:
balance, apr_pct, credit_limit and min_due are all NOT NULL, and
credit_limit carries `check (credit_limit > 0)`. The guards are here anyway,
because "the database will not allow it" is a claim about the database, and
this file is also handed rows straight out of a form, out of a test, and out
of whatever the next feature builds.
```

<a id="n210"></a>

### n210 · `CENTS_PER_DOLLAR`

```text
A second, unrelated 100. This one is not a unit conversion between two ways
of writing a rate; it is the rounding grain of a dollar amount, used by
toCents below. Naming them separately is what keeps a later edit to one from
being read as an edit to both.
```

<a id="n211"></a>

### n211 · `UTILIZATION_THRESHOLD`

```text
The share of a credit line that can sit on it before the number is worth
reacting to. Thirty percent is the figure the scoring models are usually
described in terms of, and it is exported rather than written as 0.3 in a
component for the usual reason: the bar's threshold marker, the colour of
the percentage above it, and the colour of each card's own figure are all
the same rule, and a rule that exists in three places is three rules.
```

<a id="n212"></a>

### n212 · `toFinite`

```text
A value from a row as a usable number, or null.

Number() rather than trusting the input, for the same reason lib/format.js
coerces: PostgREST sends numeric columns as JSON numbers, but the same rows
also arrive from a form, and numeric(12,2) is one driver setting away from
arriving as a string. Number("1250.40") is 1250.4 and Number("") is 0 — the
second of which is the trap, so an empty string is rejected before it can
become a confident zero.

Number.isFinite is doing three jobs at once: it rejects NaN, and it rejects
both infinities, which is what stops a bad value from entering a sum at all.
```

<a id="n213"></a>

### n213 · `toCents`

```text
A dollar amount rounded to the cent.

Money is decimal and binary floating point is not, so 0.1 + 0.2 is
0.30000000000000004 and an interest figure comes out of a multiplication
with a tail of digits that are not really there. Rounding at the point each
amount becomes an amount keeps that tail from accumulating through the sums
below — and keeps a total from disagreeing in the last decimal place with
the figures a person can add up on screen themselves.
```

<a id="n214"></a>

### n214 · `monthlyInterest`

```text
What one card costs to hold for a month, in dollars.

The APR is an annual rate, so it is divided by twelve to get the monthly
one. That is the simple-interest reading of the number, and it is the right
one here: it answers "what did this month cost me", which is the question
the meter on the dashboard asks. It is deliberately not a compounding or
average-daily-balance calculation — those need a statement cycle, a payment
date, and a transaction history, none of which this app has, and inventing
them would make the figure less true rather than more precise.
```

<a id="n215"></a>

### n215 · `totalMonthlyBleed`

```text
Every card's monthly interest, added up.

An empty list totals 0, not null: nobody owing anything genuinely pays zero
interest, and that is a real answer rather than a missing one. What the
dashboard does with a zero — show an invitation instead of a row of noughts
— is the screen's decision, not this function's.

A card whose interest cannot be computed makes the whole total null, rather
than being skipped. Skipping is the tempting option because it always
produces a figure, and that is exactly what is wrong with it: the figure
would be too low, in the app's most prominent number, with nothing on screen
saying so. A person would read a smaller bleed than they actually have and
have no way to know. Refusing to total is a visible gap; quietly totalling
the rows we happen to like is an invisible lie about money.
```

<a id="n216"></a>

### n216 · `annualBleed`

```text
The same figure over a year.

Twelve times the monthly total, and not a re-derivation from the APRs: the
annual number sits directly under the monthly one on screen, and the two
have to be the same fact stated twice. Deriving them separately would let
rounding put them a cent apart, which is small, visible, and impossible to
explain to someone looking at both at once.

It is a projection, not a forecast — what the next twelve months cost if
nothing changes. The screen says so in those words rather than presenting it
as a prediction the app cannot make.
```

<a id="n217"></a>

### n217 · `cardUtilization`

```text
How much of one card's credit line is being used, as a fraction: 0.42 means
42%. A fraction rather than a spoken percent because that is what
Intl.NumberFormat's style:"percent" consumes, so the number reaches the
screen without anyone multiplying it back up — see formatRatio in
lib/format.js.

The guard is `limit > 0`, not `limit !== 0`. Written as a not-equal it would
pass a negative limit through and produce a negative utilisation, which
renders as "-40%" and compares as comfortably under the threshold. A ratio
of a balance to a credit line only means anything when there is a credit
line, so that is what is checked.

Over-limit balances are left alone: a ratio above 1 is a true statement
about a real situation, and clamping it here would hide it. The bar that
draws it caps its own fill at the track width, which is a drawing problem,
solved where the drawing happens.
```

<a id="n218"></a>

### n218 · `overallUtilization`

```text
The same ratio across every card: total balances over total credit lines.

Deliberately not the average of the per-card ratios. Those are two different
numbers and only this one is meaningful — a $50 balance on a $500 card and a
$9,000 balance on a $10,000 card average to 55%, while the actual share of
available credit in use is 86%. Averaging a ratio gives every card an equal
vote regardless of size, which is not how a credit line works.

Null when there are no cards, since the denominator is then 0 — and "no
utilisation" is the honest answer for someone with no credit lines, not 0%,
which would read as the healthiest possible position.
```

<a id="n219"></a>

### n219 · `balanceGrowsFlag`

```text
Whether paying only the minimum on this card leaves the balance larger than
it started.

This is the one calculation in the file that changes what someone should do
rather than describing where they are. When a month's interest exceeds the
minimum payment, the card is not being paid down at all: the payment lands,
the interest is added, and the balance ends the month higher than it began.
Nothing on a statement says this — the statement shows a payment received —
which is why it earns a badge on the card rather than a figure among the
others.

False, not null, when the numbers are unusable. The three states are "the
balance grows", "it doesn't", and "we can't tell", and only the first is
worth a warning; folding the third into it would put an alarming red flag on
a card because of a missing field. An unknown is not a warning.
```

<a id="n220"></a>

### n220 · `isUtilizationHigh`

```text
Whether a utilisation ratio is above the threshold — the single rule behind
every red-or-green decision in the dashboard.

Strictly greater than, so 30% exactly counts as under: the threshold is a
ceiling to stay at or below, and a figure sitting precisely on it has not
crossed anything.

null is false rather than an error. A card with no usable credit limit has
no utilisation to be high, and the screen renders nothing for it at all; a
caller that asks anyway gets the non-alarming answer.
```

<a id="n221"></a>

### n221 · file overview

```text
Payoff order

Two ways to sequence the same debts, and the only two this app offers.
Avalanche pays the highest interest rate first, which costs the least in
total interest. Snowball pays the smallest balance first, which clears whole
cards soonest. Neither is a calculation about money — no figure on screen
changes when the order does — so nothing below computes anything. They are
orderings, and they return the cards in one.

Both copy before sorting. Array.prototype.sort mutates in place, and the
array these are handed is the one hooks/useCards.js is holding in state:
sorting it directly would rewrite React's own copy behind its back, so the
summary above the list and the list itself would be reading an array that
changed without a render. The spread is not a defensive habit here, it is
the difference between a pure function and a bug.

Why the tie-breaks go three deep

Two cards at 24.99%, or two at $1,200.00, are a real and ordinary thing —
people carry cards from the same issuer on the same terms, and round-number
balances collide. A comparator that returns 0 for them leaves their relative
order to whatever the input order happened to be, and the input order is a
fetch away from changing: today it is created_at descending out of
lib/cards.js, tomorrow it is whatever the next query orders by. The ranks on
screen would silently swap between one load and the next, on a list whose
whole purpose is to say which card to pay first.

So each comparator falls through to a second financial key, and then to the
id — which is unique, so the chain can never reach the end still undecided.
The second key is chosen to mean something rather than to merely break the
tie: at equal APRs the larger balance is accruing more, and at equal
balances the higher APR is costing more. The order stays defensible if
anyone asks why one of two identical-looking cards is above the other.
```

<a id="n222"></a>

### n222 · `AVALANCHE`

```text
The two payoff strategies, as the ids the rest of the app passes around.

These moved down here from lib/payoff.js when the simulator arrived, and the
move is worth a note because the ids read like vocabulary rather than
arithmetic. The reason is dependency direction: simulatePayoff below has to
pick a target card each month "by the active strategy", which means this file
now needs to map an id to one of the two orders directly beneath it. Reaching
up to payoff.js for the ids would make the two modules import each other —
and the alternative, writing the literal "snowball" in an if-statement here
while payoff.js holds the constant, is exactly the drift that having a
constant was meant to prevent.

So the id lives beside the sort it names, and lib/payoff.js re-exports both.
Nothing else changed: every component still asks payoff.js what the
strategies are, because that is still the module that answers questions
about strategies — which one is the default, how many cards make an order
worth showing, whether a string off localStorage is one of them.
```

<a id="n223"></a>

### n223 · `compareValues`

```text
One comparison between two values that may be null, in either direction.

Nulls sort last both ways, which is why the direction is applied to the
difference rather than to the whole result. A card with an unusable APR
cannot be placed by APR, and the bottom of the list is the honest place for
it: sorting it to the top under a "pay this first" heading would be an
instruction derived from a value we do not have. The columns behind these
are NOT NULL in the schema, so this is the defensive branch — but these
functions are also handed rows straight out of a form, before any database
has checked them.
```

<a id="n224"></a>

### n224 · `aprHeat`

```text
Where one card's APR sits between the lowest and highest in the set, as a
fraction: 1 is the worst rate someone is carrying, 0 the best of a bad lot.

It exists so the screen can shade a card by how expensive its rate is, and
it is deliberately relative rather than absolute. There is no such thing as
a hot APR in the abstract — the honest absolute scale would put 22%, 24% and
25% at nearly the same shade, which is true and useless, since the question
a payoff list answers is "which of mine is worst", not "is this bad by
national standards". The APR itself is printed on every card for the
absolute answer.

All-equal rates, and a set of one, come back as 1 rather than 0. With no
spread there is no cooler card to contrast with, and shading every card down
to nothing would say these rates are mild when what is actually true is that
they are all the same.

Unusable rows on other cards are skipped instead of poisoning the result,
which is the opposite of what totalMonthlyBleed does with them — and for the
opposite reason. A total that quietly drops rows is a figure someone acts on
that is wrong by the amount it dropped. This is a shade, it sits beside the
rate it describes, and one unreadable neighbour is no reason to stop
colouring the rest.
```

<a id="n225"></a>

### n225 · file overview

```text
Payoff simulation

Everything above this line describes where someone is standing. This part
answers the other question — when does it end, and what does getting there
cost — and it is the only thing in the file that iterates.

It is a simulation rather than a formula, and that is a deliberate choice
rather than a shortcut not taken. There is a closed-form expression for the
number of months it takes to clear a *single* balance at a fixed payment,
and it is genuinely exact. It is also useless here, because the thing being
modelled is not one balance: it is a set of them, where the payment on each
depends on which ones are still alive, the target switches the moment a card
hits zero, and the freed-up minimum from that card lands on the next one.
Those are discrete events, one per month, and a formula that assumed them
away would be answering an easier question very precisely.

So the loop below is the specification, not an implementation of one. Each
month happens the way a month happens.

Rounding

Every amount is passed through toCents at the moment it becomes an amount —
after the interest multiplication, after each subtraction, on every running
total. That is not defensive habit. A payoff runs sixty to four hundred
iterations, each with a multiplication by a rate like 0.0208333…, and the
binary-float residue from an unrounded pass compounds across them: totals
drift into digits that do not exist in dollars, a balance lands on
0.0000000001 instead of zero and the card is never cleared, and the loop
runs to its cap on a debt that was actually paid off. Rounding at each step
keeps every intermediate value a real dollars-and-cents figure, which is
also what makes the total interest agree with a column of monthly figures
someone adds up by hand.
```

<a id="n226"></a>

### n226 · `MAX_SIMULATED_MONTHS`

```text
The backstop, not the guard.

The real protection against an endless loop is the arithmetic check below —
it recognises the non-terminating case up front and says so in the result,
which is a thing the screen can explain to a person. This is the second line
of defence behind it: if some input gets past that check and still fails to
converge, the loop stops here rather than hanging the tab.

Fifty years. Far past any real payoff — the slowest plausible one is fifteen
or twenty — so it can only be reached by a case the guard failed to catch,
which is exactly when a backstop should fire. Reaching it is reported as a
debt that does not clear, because from the reader's point of view that is
what a payoff beyond half a century is.
```

<a id="n227"></a>

### n227 · `toSimulationCards`

```text
The cards as the loop needs them: mutable working copies, with the monthly
rate worked out once instead of on every iteration.

Null if any row is unusable, matching totalMonthlyBleed rather than aprHeat.
The same reasoning applies and applies harder here: a payoff date computed
from a subset of someone's debt is not a slightly optimistic date, it is a
date for a different debt, and nothing on screen would say which cards it
left out.

The keys `id`, `balance` and `apr_pct` are named to match the card rows on
purpose — avalancheOrder and snowballOrder read exactly those three, so the
comparators sort these working copies without a translation step, and the
order the simulation follows is the same order the list on screen is in.
```

<a id="n228"></a>

### n228 · `orderedBy`

```text
The cards in the order the chosen strategy pays them, over whatever is left.

Avalanche is the else branch, exactly as in orderCards in lib/payoff.js: an
unrecognised strategy simulates the cheaper order rather than throwing. The
two functions agree because they are the same decision, and they have to —
a simulation that paid the cards down in a different order from the list on
screen would be a projection of a plan nobody is following.
```

<a id="n229"></a>

### n229 · `monthsFromNow`

```text
A calendar month, `months` from now, as the first of that month.

The first rather than today's day-of-month, because the simulation has no
day in it. It counts whole months, so the honest output is a month — and
formatMonth in lib/format.js renders it as one ("March 2029"). Anchoring to
the 1st also sidesteps the classic overflow: January 31st plus one month is
March 3rd in JavaScript, which would be a payoff date in the wrong month.

Local parts in, UTC date out. getFullYear/getMonth read the month the person
is actually living in, and Date.UTC pins the result to midnight UTC so the
formatter — which is fixed to UTC, see the note in lib/format.js — prints
back the same month it was given, in every timezone.
```

<a id="n230"></a>

### n230 · `neverClears`

```text
The result for a debt that never clears.

A shape, not a null and not a throw. Null is already this file's word for
"we could not work it out", and this is the opposite of that: it is a
definite, computed finding — the payments do not cover the interest — and it
is the single most important thing the simulator can tell someone. It comes
back as a result with `clears: false` so the screen can say it in words.

Every figure alongside it is null rather than 0 or Infinity. There is no
payoff date, so there is no date; the total interest is unbounded, so it is
not a number. `balances` is empty for the same reason: charting the balance
climbing would need a horizon to stop at, and any horizon this file picked
would be an invention. The line simply is not drawn, and the sentence
explains why — see components/PayoffSimulator.jsx.
```

<a id="n231"></a>

### n231 · `simulatePayoff`

```text
Paying this debt down, month by month, at this extra payment, in this order.

Returns null when the cards cannot be simulated at all — an unusable row, an
empty list, a negative extra payment — keeping the file's one meaning for
null. Everything else comes back as a result object:

  clears        whether the debt is ever paid off at all
  months        whole months until the last balance hits zero
  totalInterest every cent of interest paid on the way there
  payoffDate    the month that lands in, as a Date
  balances      the total owed at the end of each month, for the chart —
                index 0 is today, so its length is months + 1

`today` is a parameter with a default rather than a call to new Date() in
the body, which is what keeps this function pure in the sense the rest of
the file is: called with a date it is deterministic and testable, and the
default is a convenience for the screen, which always means now.
```

<a id="n232"></a>

### n232 · `if (owed === 0) {`

```text
Nothing owed is not a degenerate case to reject: it is a debt that is
already paid, and zero months is the true answer. Returning early also
keeps it away from the guard below, which would otherwise read "no
payments, no interest" as a debt that never clears.
```

<a id="n233"></a>

### n233 · `committed`

```text
The guard: does this debt clear at all?

Every month, the same amount goes out — the sum of every minimum, plus
the extra. That total does not fall as cards are cleared, because a
cleared card's minimum is not saved, it is rolled onto the next card
(step 3 in the loop). So the payment is a constant, and the question is
only whether it beats the interest.

If it does not, the balance ends every month higher than it started, next
month's interest is therefore larger, and the gap widens forever. No cap
and no amount of patience changes that, which is why this is checked
before the loop rather than discovered by it.

If it does, termination is guaranteed: the balance strictly falls, so
interest falls with it, so the margin between payment and interest only
grows. The loop below cannot fail to end.

Strictly greater, so a payment exactly equal to the interest counts as
never clearing — because it is. The balance would sit unchanged forever.
```

<a id="n234"></a>

### n234 · `for (const debt of debts) {`

```text
-- 1. Interest, before anything is paid ----------------------------
Interest first, because that is the order it happens in: the month's
charge lands on the balance and the payment arrives against the total
that includes it. Paying first and charging interest on the remainder
would quietly understate every figure this function returns.
```

<a id="n235"></a>

### n235 · `pool`

```text
-- 2 & 3. Minimums, and the pool -----------------------------------
The pool starts as the extra payment and collects everything not spent
on a minimum. Three things feed it, and they are the same thing seen
from three angles: money committed to this debt that no minimum needs.
```

<a id="n236"></a>

### n236 · `due`

```text
A card with a balance takes its minimum — but no more than it owes.
Capping at the balance is what stops a $50 minimum from being paid
into a $12 balance and losing the other $38; the remainder falls
through to the pool below, where it goes to work on the target.
```

<a id="n237"></a>

### n237 · `pool = toCents(pool + (debt.minimum - du`

```text
Step 3, and the engine of the whole method: whatever this card did
not need of its minimum joins the pool. For a card cleared in an
earlier month that is the entire minimum — it is done, and the money
that used to hold it steady now goes at the next card instead. This
is why a payoff accelerates rather than running at a constant rate,
and it is a single subtraction.
```

<a id="n238"></a>

### n238 · `remaining`

```text
-- 4. The pool, onto the target ------------------------------------
The order is recomputed every month, over the cards that still have a
balance, because the strategy is a rule and not a fixed queue: under
snowball the smallest balance changes hands as cards shrink, and a
queue frozen at month one would stop matching the order shown on the
dashboard.
```

<a id="n239"></a>

### n239 · `for (const debt of remaining) {`

```text
The whole pool goes at the first card in that order — the single target
— and the loop is here for one reason: the pool can be larger than the
target's balance. When it is, the card is cleared and the remainder
moves to the next card in the same order, in the same month, rather
than being paid into a zero balance and lost. Nobody sends a bank $900
to settle $300 and shrugs at the change.
```

<a id="n240"></a>

### n240 · `owed = totalOf(debts, (debt) => debt.bal`

```text
-- The month, recorded ---------------------------------------------
One point per month for the chart, and the loop's own condition. A card
that reached zero this month is simply a card with no balance from here
on: nothing removes it from the array, because its minimum is still
needed by step 3 above every month for the rest of the run.
```

<a id="n241"></a>

### n241 · `if (owed > 0) return neverClears();`

```text
Falling out of the loop still owing something means the backstop fired,
not that the debt was paid. Reported as a debt that does not clear: after
fifty years the distinction between "never" and "not in any timeframe
worth showing" is not one a person needs drawn for them.
```

<a id="src-lib-format-js"></a>

## `src/lib/format.js`

<a id="n242"></a>

### n242 · `CURRENCY`

```text
Turning stored numbers into the strings a person reads.

Two rules hold this file together.

First: no string concatenation. "$" + amount.toFixed(2) is wrong in ways that
only show up later — it has no thousands separators, it puts the symbol on
the wrong side for most of the world's currencies, and it silently prints
"$NaN" when handed something that isn't a number. Intl.NumberFormat is the
platform's own answer to all of that, it ships in every browser this app
supports, and it costs nothing to use.

Second: the formatters are built once, here, at module scope. Constructing an
Intl.NumberFormat is genuinely expensive — it resolves a locale and builds a
pattern — and a list of cards re-rendering would otherwise construct one per
figure per render. Built once and reused, they are effectively free.

The locale is pinned to "en-US" rather than left to the browser. The amounts
in this app are US dollars: there is no currency column on credit_cards and
nothing converts anything. Passing undefined would let a browser set to
de-DE render a dollar figure as "1.234,56 $" — correctly formatted German
for a number that is not German. Pinning the locale to match the fixed
currency keeps the two from disagreeing. The day the app holds more than one
currency, that is the day this takes a currency argument.
```

<a id="n243"></a>

### n243 · `PERCENT`

```text
APR is stored the way it is spoken: 24.99 means 24.99%. It is never a
fraction anywhere in this codebase — not in the column, not in a component,
not here.

Which rules out style: "percent". That option assumes the *fraction* form and
multiplies by 100 on the way out, so it would render our 24.99 as "2,499%".
The usual workaround — divide by 100 on the way in — would mean the app holds
two different representations of one number and every screen has to know
which one it has. That is the bug this avoids by never doing the division.

style: "unit" with unit: "percent" formats the number as given and appends
the sign as part of the pattern. No arithmetic, no concatenation.

Two decimals minimum so a column of rates lines up under the mono face; three
maximum because apr_pct is numeric(6,3) and 99.999 is a real, storable rate
whose last digit should not be rounded away.
```

<a id="n244"></a>

### n244 · `RATIO`

```text
A utilisation ratio, as a percentage.

This is the other half of the note above, and the reason both formatters can
exist in one file without contradicting each other. style: "unit" formats the
number as given, which is what an APR needs: apr_pct holds 24.99 and means
24.99%. style: "percent" assumes the *fraction* form and multiplies by 100
itself, which is what a utilisation needs: cardUtilization() returns 0.42 and
means 42%.

Two representations, two formatters, and — the part that matters — no
arithmetic in either. Nothing here converts between the forms; each function
is simply pointed at the form its input already has. The one place the two
representations meet is the APR division in lib/finance.js.

No decimal places. A utilisation is a rough position, not a measurement:
"42%" is the whole of what someone does with it, and "41.7%" implies a
precision that a balance changing daily does not have.
```

<a id="n245"></a>

### n245 · `DATE`

```text
A due date, as a day someone would say out loud.

Why the formatter is pinned to UTC

due_date is a Postgres `date`: a calendar day, with no time of day and no
zone attached. It arrives as "2026-09-15" and means the fifteenth, full stop.

new Date("2026-09-15") does not preserve that. A bare date string is parsed
as midnight *UTC*, producing an instant — and an instant rendered by a
formatter left on the local zone is a different day for everyone west of
Greenwich. In New York that instant is 8pm on the 14th, so a card would show
a due date one day before the one that was entered, on every machine in the
Americas, and correctly everywhere else. That combination is what makes the
bug survive review: it looks right where it is usually looked at.

timeZone: "UTC" reverses exactly the shift the parse introduced. The day is
read as UTC and printed as UTC, so it comes back out as the day it went in,
in every zone.

dateStyle rather than a hand-assembled day/month/year, for the same reason
the currency above is not built by concatenation: the order of the parts, the
separators, and the month's name are all locale decisions, and Intl already
knows them.
```

<a id="n246"></a>

### n246 · `MISSING`

```text
PostgREST sends numeric columns as JSON numbers, so these normally receive a
number already. Number() is here for the case where that assumption slips —
a string arriving from a form, a column read through a different path — since
Intl throws on a string rather than coercing it, and a thrown formatter takes
the whole page down over a cosmetic detail.

A value that genuinely isn't a number gets an em dash: "we don't have this"
is a true statement, where "$NaN" is noise that looks like a bug in the money
rather than a gap in the data.
```

<a id="n247"></a>

### n247 · `formatRatio`

```text
The em dash rather than null, matching the two above rather than formatDate.

Callers that want to render nothing at all already have a cleaner way to know
that: the finance functions return null for a card with no usable credit
limit, so the check happens before the value ever reaches a formatter. By the
time something is being formatted, the intent is to show it — so the fallback
here is for the case where a number was expected and turned out not to be
one, which is exactly what "—" says.
```

<a id="n248"></a>

### n248 · `formatDate`

```text
null rather than the em dash the three above fall back to, and that difference
is deliberate. A card without a balance would be a card missing something it
is supposed to have, which is worth marking; a card without a due date is
simply a card nobody has entered a due date for. The caller renders nothing
at all in that case — see components/CardItem.jsx — rather than a dash
standing in for a fact that was never promised.
```

<a id="n249"></a>

### n249 · `MONTH`

```text
A month, as a month — "March 2029".

The payoff simulator counts whole months and has no day in it, so this is
the whole of what simulatePayoff knows. formatDate would render the same
Date as "Mar 1, 2029", which is a day, and a day is a claim: it would tell
someone their debt clears on a Thursday, when what was computed is the
month it lands in. The precision has to match the arithmetic that produced
it, and a payoff four years out is a month at best.

Long month rather than short. The figure it labels is a small one, printed
once, in a place someone stops to read, and "March 2029" is how it would be
said out loud — the abbreviation on a card's due date is there to fit a
column of them, which this is not.

UTC for the same reason as the formatter above, and it is load-bearing here
rather than defensive: simulatePayoff builds its date with Date.UTC, so the
only reading that returns the month it was given is a UTC one. Left on the
local zone, everyone west of Greenwich would see the previous month.
```

<a id="n250"></a>

### n250 · `COMPACT_CURRENCY`

```text
Money with the middle digits taken out — "$12K".

For the axis of the payoff chart and nothing else. An axis is a scale, not a
figure: it exists so a line can be read against it, and "$12,480.00" repeated
six times down the side of a chart is six times the ink for a precision
nobody is reading off it. Every exact number in that panel is printed as
text, in full, beside the chart.

notation: "compact" is Intl's own answer, so the thresholds and the letters
come from the locale rather than from a hand-rolled divide-by-a-thousand.
```

<a id="n251"></a>

### n251 · `formatMonth`

```text
null rather than the em dash, matching formatDate: both of these take a date
that a caller is expected to have checked for, and both leave "render
nothing at all" available as the answer. simulatePayoff returns a null
payoffDate for a debt that never clears, and the screen has a sentence for
that case rather than a dash where a date would go.
```

<a id="src-lib-payoff-js"></a>

## `src/lib/payoff.js`

<a id="n252"></a>

### n252 · file overview

```text
Which payoff order is selected, as a value the whole app agrees on.

Three things need to know that there are exactly two strategies: the toggle
that offers them, the hook that stores the choice in localStorage, and the
page that sorts the list by it. Left to themselves each would grow its own
copy of the pair — a string in a radio's value, a different string in a
stored key, a third in an if-statement — and the day a third strategy
arrives, or one is renamed, two of the three would be updated. Hence one
module: the ids, the guard, and the mapping from an id to the sort — the ids
themselves now re-exported from lib/finance.js, for the reason given below.

The labels are not here. "Avalanche" and "Snowball" are words on a button,
and words on a button belong to the component that draws it — the same split
lib/finance.js and lib/format.js keep between a number and its rendering.
```

<a id="n253"></a>

### n253 · `export { AVALANCHE, SNOWBALL };`

```text
The two ids, re-exported rather than declared.

They are defined in lib/finance.js, beside the two sort functions they name,
because simulatePayoff there has to map an id to an order and this module
already imports from that one — declaring them here as well would either
make the two files import each other or leave the literal "snowball" written
in both.

Re-exported because this is still the module the app asks about strategies:
every component imports the pair from here, alongside the default and the
guard, and none of them should have to know that the ids happen to live one
layer down with the arithmetic.
```

<a id="n254"></a>

### n254 · `DEFAULT_STRATEGY`

```text
Highest interest rate first. The default because it is the one that costs
less, and a default that quietly costs someone money is not a neutral
choice — the toggle beside it makes the other order one click away for
anyone who wants it.
```

<a id="n255"></a>

### n255 · `RANKABLE_MINIMUM`

```text
How many cards it takes before an order is a thing worth showing.

Two. One card has no payoff order — a rank of "1" on the only card someone
owns states nothing, and a control offering two ways to sort a list of one
is a question with one answer. Exported rather than written as a bare 2 in
both the toggle and the list for the same reason UTILIZATION_THRESHOLD is
exported from lib/finance.js: the rule is one rule, and the two places that
apply it have to agree or the ranks appear without the control that explains
them.
```

<a id="n256"></a>

### n256 · `isStrategy`

```text
Whether a value is one of the two strategies.

The guard exists because one of the callers reads from localStorage, which
is a string store anyone can edit and which outlives every version of this
app. Whatever comes back from it is untrusted input — a value from a build
six months ago, a hand-typed experiment, or null on a browser that has never
seen this app — and the only safe reading of "not one of the two" is to fall
back to the default rather than to sort by a strategy that does not exist.
```

<a id="n257"></a>

### n257 · `orderCards`

```text
The cards in the selected order.

Avalanche is the else branch rather than a lookup with a default, so an
unrecognised strategy sorts by the cheaper order instead of throwing or
returning the list untouched. There is no state in which this screen should
render an unordered list under a heading that promises an order.
```

<a id="src-lib-site-js"></a>

## `src/lib/site.js`

<a id="n258"></a>

### n258 · `SITE_NAME`

```text
Plain data about the site, kept out of the components that render it.
`src/lib/` is for non-visual code: constants, helpers, API clients — anything
that isn't a React component. Pages import from here so the copy lives in one
place instead of being retyped into JSX.
```

<a id="src-lib-supabase-js"></a>

## `src/lib/supabase.js`

<a id="n259"></a>

### n259 · `import { createClient } from "@supabase/`

```text
The one Supabase client for the whole app.

createClient() returns more than an HTTP wrapper: the instance owns the auth
state — the tokens in localStorage, the background timer that refreshes them
before they expire, and the list of onAuthStateChange listeners. Creating a
second client would mean two objects independently reading and writing the
same storage key, each unaware of the other's refreshes. So it is created
exactly once, here, and every other module imports this instance rather than
calling createClient again.

The credentials come from .env.local, never from source. Vite reads that file
when the dev server starts and again at build time, and substitutes
`import.meta.env.VITE_*` with the literal string in the output. Only names
prefixed VITE_ are exposed to the browser — that prefix is the guard that
stops an unrelated secret in the same file from being bundled by accident.

The anon key is a *publishable* key: it is designed to ship in a browser
bundle, identifies the project, and carries no privileges of its own —
everything it can reach is governed by row-level security on the server. It
still lives in .env.local (which is gitignored) rather than in this file, so
the project's configuration sits in one place and swapping environments is a
matter of changing a file, not editing code.
```

<a id="n260"></a>

### n260 · `if (!supabaseUrl || !supabaseAnonKey) {`

```text
Fail at startup rather than at the first login attempt. A missing variable
otherwise surfaces as an opaque "Invalid URL" thrown from deep inside the
client, at the moment someone presses a button; this names what is missing
and where to put it. Note the restart: Vite reads .env.local once, at boot,
so editing it while the dev server is running changes nothing.
```

<a id="src-pages-auth-css"></a>

## `src/pages/Auth.css`

<a id="n261"></a>

### n261 · `.auth`

```text
Shared by /signup and /login. The two are the same screen with different
copy, so they share one stylesheet instead of keeping two near-identical
copies in sync. Same rule as every other file here: no hex codes, no raw
pixel measurements. Anything not literally on the scale is written as a
multiple of a token so it still moves if the scale changes.
```

<a id="n262"></a>

### n262 · `.auth__hint`

```text
Both email fields and both password fields are .input from
styles/controls.css. This file used to hold a copy of that rule and
Cards.css held the other, byte for byte the same — including the note about
mobile Safari zooming a sub-16px field, which was true in both places and is
now written once.
```

<a id="n263"></a>

### n263 · `padding: var(--space-3) var(--space-4);`

```text
--danger, not --debt. The two carry the same hex right now, but this panel
means "the server rejected that", which has nothing to do with money owed;
see the note in tokens.css for why they are kept as separate tokens.

Colour is not left to carry the message alone. The tinted --danger-bg gives
the text its own region rather than leaving it loose in the form, the
hairline draws the edge of that region, and role="alert" in the JSX makes a
screen reader announce it the moment it appears — so the message still
lands for anyone who cannot distinguish the tint from the card behind it.
```

<a id="n264"></a>

### n264 · `.auth__alt`

```text
The form's one action is .button .button--primary — the accent fill, for the
thing the page is asking for. It needs no rule of its own: it is the last
child of a stretch column, so it is already full width, which is the emphasis
a login screen's submit wants without a size written for it.
```

<a id="n265"></a>

### n265 · `.auth__secondary-action`

```text
"Go to log in", on the "check your email" panel. .button .button--secondary,
the same quiet pill as the 404 page's way back and the landing page's log in
— all three are "you are done here, go there next" rather than the primary
action of a screen.

The alignment is the only thing this adds. The card is a stretch column, and
a button stretched across it would read as a form's submit on a panel that
has no form.
```

<a id="src-pages-dashboard-css"></a>

## `src/pages/Dashboard.css`

<a id="n266"></a>

### n266 · `.dashboard`

```text
The page at "/dashboard". Tokens only, same rule as every other stylesheet
here.

The column, and what separates the things in it

Four blocks, one under the next: the bleed meter, the payoff order, the list
of cards, the simulator. There is exactly one gap value between them, and it
is --space-6.

That is a step up from the --space-5 this used to run at, and the step is the
whole point. --space-5 is the scale's "elements within a card" value — it is
what the cards use between their own figures and what the summary uses
between its two halves. Using the same value between the panels as inside
them means the page has one rhythm at two levels of the hierarchy, so a
reader gets no help telling where one thing ends and the next begins.
--space-6 is the next step up, which is the one the scale reserves for
separating cards and sections. Nothing on this page is separated by a value
that is not a step on that scale.

The gutters follow the same reasoning one level out: --space-8 above the
title, so the page starts below the header rather than against it.

One focal element

The bleed meter is the only thing on this screen with the roomy padding and
the large radius. Every other panel — the card list's rows, the simulator —
sits at --space-5 and --radius-md. That is deliberate and it is most of what
makes the hierarchy read: the summary is not louder because it shouts, it is
louder because everything around it agreed to be a card.
```

<a id="n267"></a>

### n267 · `@media (max-width: 25rem) {`

```text
At 320-400px the page's own gutters are competing with the padding inside
every panel for the same few pixels, and the panels need theirs more — a
figure pressed against a hairline reads as broken in a way a narrower page
margin does not. The outer gutter gives way; the panels keep theirs.

See tokens.css for why this one breakpoint is a raw length.
```

<a id="n268"></a>

### n268 · `.demo-notice`

```text
The demo's "sample data" notice (pages/DemoDashboard.jsx). --info because it
is a neutral fact about the screen, not a warning and not money. The border
rather than a fill keeps it quieter than the bleed meter below it, which is
still the page's focal element.
```

<a id="src-pages-dashboard-jsx"></a>

## `src/pages/Dashboard.jsx`

<a id="n269"></a>

### n269 · `DashboardView`

```text
The dashboard's layout, given the cards and the ways to change them.

Split from where the cards come from so the same screen can run on two
sources: the signed-in user's rows from Supabase (Dashboard, below) and the
in-memory sample set at /demo (pages/DemoDashboard.jsx). `cardsState` is the
object useCards() returns; useDemoCards() returns the same shape.

`notice` is an optional element rendered under the title — the demo uses it
to say the figures are sample data.
```

<a id="n270"></a>

### n270 · `const [strategy, setStrategy] = usePayof`

```text
Which order the list is in, remembered between visits — see
hooks/usePayoffStrategy.js for why that lives in localStorage rather than
in a table. It is state on the page rather than inside either component
below because both need it: the toggle shows it, and the list is sorted by
it. Owning it here is what stops those two from being able to disagree.
```

<a id="n271"></a>

### n271 · `ordered`

```text
The same rows the summary is adding up, in payoff order. A copy — see the
note in lib/finance.js on why neither sort touches the array the hook is
holding.

Only the list is given the ordered copy. The summary above totals every
card and the order of a sum is not a thing, so handing it the sorted array
would suggest it depended on something it does not.
```

<a id="n272"></a>

### n272 · `<h1>`

```text
The page's own title, not the cards' — the section below names itself,
and two headings both reading "Your cards" would be one heading and an
echo.

No wordmark above it any more. The persistent header carries the mark
on every screen now, and a second one here would be the same brand
twice in the top two hundred pixels of the page.
```

<a id="n273"></a>

### n273 · `<DebtCommandCenter>`

```text
Above the list, and first on the page after its title, because it is
the answer to the question someone opens this screen with. The list
below is the detail behind it.

Both sections are handed the same loading and error state rather than
this page rendering one spinner over the pair of them. They are the
same request, but they are not the same statement: the list says "we
are still fetching your cards" and the summary says "we are still
adding up what they cost", and a single generic message in place of
both would be less true than either.
```

<a id="n274"></a>

### n274 · `<PayoffStrategy>`

```text
Between the two, because it belongs to both: it is a decision made
about the figure above and answered by the order of the list below.
It renders nothing until there are at least two cards to put in an
order — see the component.
```

<a id="n275"></a>

### n275 · `<PayoffSimulator>`

```text
Below the list, because it is the only thing on this page that is not
a fact. The panels above report what is true — what the debt costs,
what the cards are, which order to pay them in — and this one asks a
question about it, which is a thing to do after reading them rather
than instead of it.

It takes the strategy but not a setter: the choice is made once, by
the control above, and a second place to change it would be two
controls for one preference. The extra payment it does own is state
of its own — see the component on why that one is not lifted.
```

<a id="src-pages-landing-css"></a>

## `src/pages/Landing.css`

<a id="n276"></a>

### n276 · `.landing`

```text
The page rendered at "/". Every value here comes from styles/tokens.css —
there is not a hex code or a raw pixel measurement in the file. Sizes that
aren't literally on the scale (the wordmark's width, the hairline border on
the 404) are written as a multiple of a token rather than typed as a number,
so they still move if the scale ever changes.
```

<a id="n277"></a>

### n277 · `display: flex;`

```text
One centred column. The viewport height is claimed by .app in index.css —
svh rather than vh there, so that mobile browser chrome collapsing on
scroll doesn't leave the content shifting around. The landing page is the
one route the header stays off, so this still fills the screen: it is the
shell's only child, and flex: 1 gives it everything.
```

<a id="n278"></a>

### n278 · `align-self: stretch;`

```text
The <h1> is a flex item, so it would otherwise size to the image's
intrinsic 1024px width and leave the scaled-down mark sitting against its
left edge. Stretching it to the column and centring the image inside puts
the mark on the same axis as the tagline.
```

<a id="n279"></a>

### n279 · `width: min(100%, calc(var(--space-9) * 5`

```text
The mark ships on a square canvas with a lot of transparent air above and
below the letterforms. Cropping it to a wide box with object-fit trims that
air away, so the gap down to the tagline is the one set above rather than
whatever padding the export happened to carry. min() keeps it inside the
viewport on small screens.
```

<a id="n280"></a>

### n280 · `.landing__note`

```text
The two calls to action are .button--secondary and .button--primary from
styles/controls.css, and neither needs a rule here.

This page is where the shared shape came from. Its Sign up was the only
primary in the app already drawn as a pill; the three others were rounded
rectangles, and that split is what the audit turned up. Unifying on the pill
rather than the rectangle is what settled which of the two was the app's real
language — it was already the majority, and it is the shape that suits
Nunito's round counters and the nest mark.
```

<a id="src-pages-landing-jsx"></a>

## `src/pages/Landing.jsx`

<a id="n281"></a>

### n281 · `Landing`

```text
The page rendered at "/" — the last stop in the chain that starts in
index.html. A page is just a component; nothing about it is special to React
Router. It only becomes "the page for /" because App.jsx maps it to that path.

The stylesheet is imported here rather than pulled into index.css. Vite
bundles it either way, but co-locating it means the styles for this screen
live next to the markup they describe, and deleting the page deletes its CSS
with it. index.css stays a reset and nothing else.

The wordmark is an <img> inside the <h1> rather than a background image: it
is the page's heading, so it needs to be real content with real alt text.
Screen readers announce "nest, heading level 1"; a CSS background would
announce nothing at all. The file comes from public/, which Vite copies to
the site root untouched — hence the absolute "/brand/..." path.
```

<a id="n282"></a>

### n282 · `<nav>`

```text
<nav> so a screen reader can jump straight to the ways in.

The demo carries the accent fill: most first-time visitors want to
see the product before making an account, and the demo needs neither
an email nor a confirmation link. Log in and Sign up share the
outlined treatment, one tier down.
```

<a id="src-pages-login-jsx"></a>

## `src/pages/Login.jsx`

<a id="n283"></a>

### n283 · `navigate("/dashboard", { replace: true }`

```text
Success. The session is already in the auth context by now — signIn
resolved after onAuthStateChange fired — so this navigation lands on a
dashboard whose ProtectedRoute sees a session and lets it through.

Deliberately unpaired with setSubmitting(false): leaving the button in
its pending state through the navigation avoids a flash of "Log in" on a
form that is on its way off screen.
```

<a id="src-pages-notfound-css"></a>

## `src/pages/NotFound.css`

<a id="n284"></a>

### n284 · `.not-found__link`

```text
The way out is .button .button--secondary — a way out rather than a call to
action, so it takes the quiet pill and not the fill. The space above it is
all this adds: the code, the title and the message are one block of copy, and
the button is a separate thing to do rather than the fourth line of it.
```

<a id="src-pages-notfound-jsx"></a>

## `src/pages/NotFound.jsx`

<a id="n285"></a>

### n285 · `NotFound`

```text
Rendered for any URL that no other route matched (the "*" route in App.jsx).

<Link> instead of <a>: an <a> makes the browser throw away the page and ask
the server for a whole new document. <Link> intercepts the click, updates the
URL via the History API, and lets the router swap in the matching page — no
network round trip, no full reload.
```

<a id="src-pages-signup-jsx"></a>

## `src/pages/Signup.jsx`

<a id="n286"></a>

### n286 · `const [submitting, setSubmitting] = useS`

```text
A real pending state, not a decorative one: it is set before the network
call and cleared on every path out of it, so the button reflects work that
is actually in flight. It also disables the fields and the button, which is
what stops a double submit from creating two requests.
```

<a id="n287"></a>

### n287 · `navigate("/dashboard", { replace: true }`

```text
Email confirmation is switched off for this project, so sign-up returned
a session and the listener in AuthContext has already stored it — they
are signed in. `replace` keeps /signup out of the history stack, so Back
from the dashboard does not return to a form they have finished with.
```

<a id="n288"></a>

### n288 · `<form>`

```text
noValidate turns off the browser's own validation bubbles. They are
styled by the browser, worded by the browser, and appear in a
different place from our own messages — so the form would have two
unrelated ways of telling you the same thing. The inputs keep their
type and required attributes for semantics and autofill.
```

<a id="n289"></a>

### n289 · `<label>`

```text
htmlFor matched to the input's id is what makes the label part
of the control: clicking it focuses the field, and a screen
reader announces "Email, edit text" instead of just "edit text".
A placeholder is not a label — it disappears as soon as you
type, exactly when you might need to check what you are in.
```
