import Link from "next/link";
export const metadata = { title: "Terms and Conditions | CREWSPACE" };
export default function Page() {
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "40px 18px" }}>
      <h1>Terms and Conditions</h1>
      <h2>Your account</h2>
      <p>Give correct details and keep your password and login codes private. You are responsible for what happens in your account.</p>
      <h2>Acceptable use</h2>
      <p>Do not upload illegal, offensive or copied paid material. Do not try to break the site or access other people&apos;s data.</p>
      <h2>Your content</h2>
      <p>You keep ownership of your content. You allow us to store it and show it to the people who have access.</p>
      <h2>Removal</h2>
      <p>The Admin may remove content or block accounts that break these terms.</p>
      <h2>No guarantee</h2>
      <p>The service is provided as it is and may sometimes be unavailable. Keep your own copy of important files.</p>
      <h2>Contact</h2>
      <p>kishansingh70111@gmail.com</p>
      <p><Link href="/signup"><u>Back</u></Link></p>
    </main>
  );
}
