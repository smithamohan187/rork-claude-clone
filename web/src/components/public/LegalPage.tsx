export interface LegalSection {
  heading: string;
  body: string;
}

// Shared look of the privacy policy and terms pages: green title band and one centred white card
// with the numbered sections.
export function LegalPage({
  title,
  lastUpdated,
  sections,
}: {
  title: string;
  lastUpdated: string;
  sections: LegalSection[];
}) {
  return (
    <main className="flex-1">
      <div className="bg-brand-dark">
        <div className="mx-auto w-full max-w-[1000px] px-4 pb-14 pt-8 md:px-6 md:pb-16 md:pt-10">
          <h1 className="text-[26px] font-bold text-white md:text-[30px]">{title}</h1>
        </div>
      </div>

      <div className="mx-auto -mt-8 w-full max-w-[860px] px-4 pb-12 md:px-6">
        <article className="min-w-0 rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgb(0_0_0/0.08)] md:p-10">
          <p className="mb-4 text-[13px] text-muted-foreground">Last updated: {lastUpdated}</p>
          {sections.map((s, i) => (
            <section key={s.heading} id={`section-${i + 1}`} className="scroll-mt-24">
              <h2 className="mb-1.5 mt-6 text-[17px] font-bold text-brand-dark">{s.heading}</h2>
              <p className="text-[15px] leading-7 text-foreground/80">{s.body}</p>
            </section>
          ))}
        </article>
      </div>
    </main>
  );
}
