import { Pages } from "@/lib/site";

const links = [
  ...Object.values(Pages).map(({ path, name }) => ({ path, name })),
  { path: "/llms.txt", name: "llms.txt" },
];

export default function PageNav() {
  return (
    <nav className="mb-6 flex gap-4 text-sm">
      {links.map(({ path, name }) => (
        <a
          key={path}
          href={path}
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          {name}
        </a>
      ))}
    </nav>
  );
}
