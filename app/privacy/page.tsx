import Link from "next/link";
export const metadata = { title: "Privacy and upload rules | CREWSPACE" };
export default function Page() {
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "40px 18px" }}>
      <h1>Privacy and upload rules</h1>
      <h2>What we store</h2>
      <p>Your name, email, password (scrambled, never readable), the student details you enter, the content you create and the files you upload.</p>
      <h2>Who can see it</h2>
      <p>The CREWSPACE Admin can see your account and the content you add. A class representative sees uploads of their own section and the uploader&apos;s name. Approved library files can be downloaded by every signed-in user.</p>
      <h2>Services we use</h2>
      <p>Data and files are kept with our hosting and database provider. Login codes are sent by an email provider. Messages you send to the AI Assistant go to the AI provider. We may use Cloudflare Web Analytics to count visits.</p>
      <h2>Upload rules</h2>
      <ul>
        <li>Upload only notes and papers that you made or are allowed to share.</li>
        <li>Do not upload books, paid material, private information or anything offensive.</li>
        <li>The Admin or a class representative may remove a file.</li>
      </ul>
      <h2>Delete your data</h2>
      <p>Use Settings to delete your account, or write to the Admin.</p>
      <h2>Contact</h2>
      <p>kishansingh70111@gmail.com</p>
      <p><Link href="/login"><u>Back</u></Link></p>
    </main>
  );
}
