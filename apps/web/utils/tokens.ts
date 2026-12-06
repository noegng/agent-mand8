// The custom font-size roles from app/globals.css. tailwind-merge must know them, or it reads text-caption as a
// colour and drops it when a class like text-steel follows.
export const textKeys = ['caption', 'meta', 'ui', 'body', 'lead', 'title', 'heading', 'headline', 'display', 'figure-sm', 'figure-md', 'figure-lg', 'figure-xl'] as const;
