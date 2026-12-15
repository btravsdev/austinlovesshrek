import Image from "next/image";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import type { PageContent } from "@/lib/map-page";

export type FieldTag = (entryId: string, fieldId: string) => Record<string, string | undefined>;

function fieldProps(tag: FieldTag | undefined, entryId: string, fieldId: string) {
  return tag?.(entryId, fieldId) ?? {};
}

export function PageView({ page, tag }: { page: PageContent; tag?: FieldTag }) {
  return (
    <main className="flex flex-1 flex-col bg-white font-sans text-black dark:bg-black dark:text-zinc-50">
      <header className="flex flex-col">
        {page.hero ? (
          <div {...fieldProps(tag, page.id, "hero")}>
            <Image
              src={page.hero.url}
              alt={page.hero.alt}
              width={page.hero.width}
              height={page.hero.height}
              priority
              sizes="100vw"
              className="h-auto w-full object-cover"
            />
          </div>
        ) : null}
        <div className="mx-auto w-full max-w-3xl px-6 pt-10">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl" {...fieldProps(tag, page.id, "title")}>
            {page.title}
          </h1>
        </div>
      </header>
      <section
        className="mx-auto flex w-full max-w-3xl flex-col gap-16 px-6 py-12"
        {...fieldProps(tag, page.id, "content")}
      >
        {page.posts.map((post) => (
          <article key={post.id} className="flex flex-col gap-8">
            <h2 className="text-3xl font-semibold tracking-tight" {...fieldProps(tag, post.id, "title")}>
              {post.title}
            </h2>
            {post.blocks.map((block) => (
              <div key={block.id} className="flex flex-col gap-4">
                {block.image ? (
                  <div {...fieldProps(tag, block.id, "img")}>
                    <Image
                      src={block.image.url}
                      alt={block.image.alt}
                      width={block.image.width}
                      height={block.image.height}
                      sizes="(min-width: 768px) 48rem, 100vw"
                      className="h-auto w-full"
                    />
                  </div>
                ) : null}
                {block.title ? (
                  <h3 className="text-2xl font-semibold tracking-tight" {...fieldProps(tag, block.id, "title")}>
                    {block.title}
                  </h3>
                ) : null}
                {block.body ? (
                  <div
                    className="space-y-4 text-lg leading-8 text-zinc-700 dark:text-zinc-300"
                    {...fieldProps(tag, block.id, "body")}
                  >
                    {documentToReactComponents(block.body)}
                  </div>
                ) : null}
              </div>
            ))}
          </article>
        ))}
      </section>
    </main>
  );
}
