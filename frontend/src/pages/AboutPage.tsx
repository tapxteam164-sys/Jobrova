import { usePageTitle } from "../hooks/usePageTitle";
import { CONTACT_EMAIL, SITE_NAME, SOURCES } from "../lib/config";

export default function AboutPage() {
  usePageTitle("About");

  return (
    <main className="mx-auto max-w-2xl animate-fade px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-3xl font-bold tracking-tight">About {SITE_NAME}</h1>
      <p className="mt-4 text-lg leading-relaxed">
        Jobs in Nigeria, posted fresh every day. Search by role, company or city, open a job, read the details and
        apply. No account needed.
      </p>

      <h2 className="mt-10 text-lg font-semibold">How it works</h2>
      <ol className="mt-3 list-decimal space-y-2 pl-5 leading-relaxed marker:text-muted">
        <li className="pl-1">We collect job posts from public job channels.</li>
        <li className="pl-1">
          We sort each one by role, location, salary, deadline and how to apply, so it is easy to read.
        </li>
        <li className="pl-1">You apply directly with the employer. We are not part of the hiring.</li>
      </ol>

      <h2 className="mt-10 text-lg font-semibold">Nigeria Jobs and Remote Jobs</h2>
      <p className="mt-3 leading-relaxed">
        <strong>Nigeria Jobs</strong> are jobs in Nigeria, collected from public job channels. <strong>Remote Jobs</strong> are jobs
        you can do from home. We only list remote jobs that are open to applicants in Nigeria, and you apply on the website where
        the job was posted. Save any job with the bookmark and find it again under Saved.
      </p>

      <h2 className="mt-10 text-lg font-semibold">Stay safe</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed marker:text-muted">
        <li className="pl-1">Never pay money to get a job or to have your application seen.</li>
        <li className="pl-1">{SITE_NAME} is free for job seekers and will never ask you for money.</li>
        <li className="pl-1">Check the company before you send personal documents.</li>
        <li className="pl-1">Be careful with offers that sound too good to be true.</li>
      </ul>

      <h2 className="mt-10 text-lg font-semibold">Where the jobs come from</h2>
      <p className="mt-3 leading-relaxed">
        Remote jobs come from{" "}
        <a href={SOURCES.jobicy.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
          {SOURCES.jobicy.name}
        </a>{" "}
        and{" "}
        <a href={SOURCES.remoteok.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
          {SOURCES.remoteok.name}
        </a>
        . Every Nigeria job shows the public channel it came from. We do not own these posts, and we cannot confirm every
        detail, so always check with the employer.
        {CONTACT_EMAIL && (
          <>
            {" "}
            If you want a job removed, write to{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-4">
              {CONTACT_EMAIL}
            </a>
            .
          </>
        )}
      </p>

      <h2 className="mt-10 text-lg font-semibold">Visit counting</h2>
      <p className="mt-3 leading-relaxed">
        We count visits anonymously to see how the site is doing. We do not store your name, phone number or IP
        address, and there is nothing to sign up for.
      </p>
    </main>
  );
}
