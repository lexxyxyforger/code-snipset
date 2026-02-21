import { codeToHtml } from "shiki"

export async function highlight(code: string, lang: string, theme: string) {
return await codeToHtml(code, {
lang,
theme
})
}