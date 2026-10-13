import { IconBrowser } from "@/components/IconBrowser";
import { CopyCommand } from "@/components/CopyCommand";
import { categories, icons, styles } from "@/lib/icons";

const REACT_EXAMPLE = `import { HeartIcon } from "healing-icons";        // outline
import { HeartIcon as HeartFill } from "healing-icons/fill";

export function Like({ liked }) {
  return liked ? <HeartFill color="tomato" /> : <HeartIcon size={20} />;
}`;

const VUE_EXAMPLE = `<script setup>
import { HeartIcon } from "healing-icons/vue";
import { HeartIcon as HeartFill } from "healing-icons/vue/fill";
defineProps(["liked"]);
</script>

<template>
  <HeartFill v-if="liked" color="tomato" />
  <HeartIcon v-else :size="20" />
</template>`;

const SVG_EXAMPLE =`// any framework / bundler
import heartUrl from "healing-icons/svg/outline/heart.svg";

<img src={heartUrl} alt="" />`;

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
      <header className="flex items-center justify-between py-5">
        <span className="text-lg font-semibold tracking-tight">Healing Icons</span>
        <nav className="flex gap-5 text-sm text-muted">
          <a href="#usage" className="hover:text-foreground">
            Usage
          </a>
          <a href="https://www.npmjs.com/package/healing-icons" className="hover:text-foreground">
            npm
          </a>
          <a href="https://github.com/hoanghuilinh/Healing-Icons" className="hover:text-foreground">
            GitHub
          </a>
        </nav>
      </header>

      <section className="py-10 sm:py-12">
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
          {icons.length.toLocaleString("en")} icons in {styles.length} styles.
        </h1>
        <p className="mt-4 max-w-xl text-lg text-muted">Search, copy SVG, or install them as React or Vue components.</p>
        <div className="mt-6">
          <CopyCommand command="npm install healing-icons" />
        </div>
      </section>

      <IconBrowser total={icons.length} styles={styles} categories={categories} />

      <section id="usage" className="mt-8 border-t border-line py-12">
        <h2 className="text-2xl font-semibold">Usage</h2>
        <p className="mt-2 text-muted">
          Styles: {styles.map((s) => <code key={s} className="mr-2 font-mono text-sm">{`healing-icons/${s}`}</code>)}
        </p>
        <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          <div className="min-w-0">
            <h3 className="font-medium">React</h3>
            <pre className="mt-2 overflow-x-auto rounded-xl bg-surface p-4 font-mono text-sm">{REACT_EXAMPLE}</pre>
          </div>
          <div className="min-w-0">
            <h3 className="font-medium">Vue 3</h3>
            <pre className="mt-2 overflow-x-auto rounded-xl bg-surface p-4 font-mono text-sm">{VUE_EXAMPLE}</pre>
          </div>
          <div className="min-w-0">
            <h3 className="font-medium">Plain SVG</h3>
            <pre className="mt-2 overflow-x-auto rounded-xl bg-surface p-4 font-mono text-sm">{SVG_EXAMPLE}</pre>
          </div>
        </div>
      </section>

      <footer className="border-t border-line py-8 text-sm text-muted">Healing Icons · MIT License</footer>
    </div>
  );
}
