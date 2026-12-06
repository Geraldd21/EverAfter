import "./Home.css";
import "./Safety.css";
import { Link } from "react-router-dom";

const UPDATED = "December 2026";
const CONTACT = "helpsupport@everafter.com";

function Terms() {
  return (
    <>
      <h1>Terms of Service</h1>
      <p className="legal-updated">Last updated: {UPDATED}</p>

      <h2>1. Using EverAfter</h2>
      <p>
        EverAfter is a community where couples share their wedding journey and
        connect with wedding suppliers. By creating an account you agree to
        these terms. You must be at least 18 years old to use EverAfter.
      </p>

      <h2>2. Your account</h2>
      <p>
        Give accurate information, keep your password private, and tell us if
        you think someone else is using your account. You are responsible for
        what happens under your account.
      </p>

      <h2>3. Your content</h2>
      <p>
        You own the photos, videos, posts, comments and listings you share. By
        posting them you let EverAfter store and display them to other users of
        the service. Only post content you have the right to share, and do not
        post other people's private information without their permission.
      </p>

      <h2>4. What is not allowed</h2>
      <ul>
        <li>Harassment, hate, threats, or bullying.</li>
        <li>Spam, scams, fake reviews, or misleading listings.</li>
        <li>Nudity, graphic violence, or other offensive content.</li>
        <li>Impersonating another person or business.</li>
        <li>Attempting to break, overload, or gain unauthorised access to the service.</li>
      </ul>

      <h2>5. Suppliers</h2>
      <p>
        Suppliers are responsible for the accuracy of their listings, prices
        and availability. EverAfter only connects couples and suppliers. Any
        agreement, payment or dispute is strictly between the couple and the
        supplier, and EverAfter is not a party to it.
      </p>

      <h2>6. Reports, blocking and moderation</h2>
      <p>
        You can block other users and report posts, comments, listings and
        profiles. We may remove content or suspend accounts that break these
        terms, with or without notice.
      </p>

      <h2>7. Ending your account</h2>
      <p>
        You can delete your account at any time from Settings. Deleting your
        account removes your profile, posts, comments, messages and listings.
      </p>

      <h2>8. Disclaimers</h2>
      <p>
        EverAfter is provided "as is". We do not guarantee that the service
        will always be available or error-free, and we are not responsible for
        the conduct of users or the quality of any supplier's services.
      </p>

      <h2>9. Changes</h2>
      <p>
        We may update these terms. If we make important changes we will tell
        you in the app. Continuing to use EverAfter means you accept the
        updated terms.
      </p>

      <h2>10. Contact</h2>
      <p>Questions about these terms: {CONTACT}</p>
    </>
  );
}

function Privacy() {
  return (
    <>
      <h1>Privacy Policy</h1>
      <p className="legal-updated">Last updated: {UPDATED}</p>

      <h2>1. What we collect</h2>
      <ul>
        <li>Account details: your name, email address, and account type (couple or supplier).</li>
        <li>Profile details you add: profile picture and bio.</li>
        <li>Content you create: posts, photos, videos, comments, likes, listings, and messages.</li>
        <li>Connections: who you follow, who follows you, and who you block.</li>
        <li>Reports you send about other users or content.</li>
      </ul>

      <h2>2. How we use it</h2>
      <p>
        To run EverAfter: show your profile and posts, let you message other
        users, show supplier listings, keep the service safe, and send account
        emails such as sign-up confirmation and password reset. We do not sell
        your personal information.
      </p>

      <h2>3. Who can see what</h2>
      <ul>
        <li>Your name, profile picture, bio, posts, comments and listings are visible to other logged-in users.</li>
        <li>Your messages are visible only to you and the person you are chatting with.</li>
        <li>Your block list and the reports you file are private.</li>
        <li>Supplier contact details you put on a listing are visible to other logged-in users.</li>
      </ul>

      <h2>4. Where your data is kept</h2>
      <p>
        EverAfter uses trusted service providers to operate: Supabase (database,
        file storage and sign-in) and Vercel (website hosting). Your data is
        processed and stored by these providers on our behalf.
      </p>

      <h2>5. Your choices and rights</h2>
      <ul>
        <li>Edit your name, picture and bio any time from your profile.</li>
        <li>Delete individual posts, comments and listings.</li>
        <li>Block users and report content.</li>
        <li>Delete your account from Settings. This permanently removes your profile and content.</li>
        <li>
          You may also ask us to access or correct your personal data. Contact
          us at {CONTACT}. We follow the Philippine Data Privacy Act of 2012
          (Republic Act 10173).
        </li>
      </ul>

      <h2>6. Keeping data safe</h2>
      <p>
        We use access controls so users can only change their own data, and
        encrypted connections. No online service is perfectly secure, so please
        use a strong, unique password.
      </p>

      <h2>7. Children</h2>
      <p>EverAfter is for people aged 18 and over. We do not knowingly collect data from children.</p>

      <h2>8. Changes</h2>
      <p>We may update this policy. Important changes will be announced in the app.</p>

      <h2>9. Contact</h2>
      <p>Privacy questions or requests: {CONTACT}</p>
    </>
  );
}

function Legal({ type }) {
  return (
    <div className="home-container">
      <header className="navbar">
        <h2 className="logo">
          <Link to="/" style={{ color: "inherit", textDecoration: "none" }}>
            EverAfter<span>.</span>
          </Link>
        </h2>
        <div className="legal-links">
          <Link to="/terms">Terms</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/home">Back to app</Link>
        </div>
      </header>

      <main className="legal-main">
        <article className="legal-card">
          <p className="legal-template">
            <strong>Template notice:</strong> this text is a starting point, not
            legal advice. Replace the placeholders in [brackets] and have a
            lawyer review it before you launch publicly.
          </p>
          {type === "privacy" ? <Privacy /> : <Terms />}
        </article>
      </main>
    </div>
  );
}

export default Legal;
