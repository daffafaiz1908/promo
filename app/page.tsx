import { readFileSync } from "node:fs";
import { join } from "node:path";
import LeadFormEnhancer from "./LeadFormEnhancer";
import SliderEnhancer from "./SliderEnhancer";
import "./original.css";
import "./responsive.css";

const referenceHtmlPath = join(process.cwd(), "app", "reference-original.html");

function referenceBody() {
  const html = readFileSync(referenceHtmlPath, "utf8");
  const match = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  const body = match?.[1] ?? html;
  return body
    .replace(/<script\b[\s\S]*?<\/script>/gi, "");
}

export default function Home() {
  return (
    <>
      <LeadFormEnhancer />
      <SliderEnhancer />
      <div dangerouslySetInnerHTML={{ __html: referenceBody() }} />
    </>
  );
}
