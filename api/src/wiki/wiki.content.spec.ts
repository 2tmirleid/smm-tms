import {describe, expect, it} from "vitest";
import {withoutRemovedEmbeds} from "./wiki.content.js";

describe("Совместимость документов с удалёнными элементами TMS", () => {
    it("сохраняет подписи как текст и оставляет действующие блоки дефектов", () => {
        const doc = {
            type: "doc",
            content: [
                {type: "paragraph", content: [{type: "tmsScenario", attrs: {number: 1, label: "Оплата"}}]},
                {type: "tmsScenarios", attrs: {folderId: 2, label: "Платежи"}},
                {type: "tmsRun", attrs: {number: 3, label: "Приёмка"}},
                {type: "tmsPlan", attrs: {planId: 4, label: "Регресс"}},
                {type: "tmsDefect", attrs: {number: 5, label: "Ошибка"}},
                {type: "tmsDefects", attrs: {status: "open", folderId: 2, label: "Платежи"}},
            ],
        };

        const cleaned = withoutRemovedEmbeds(doc);
        const paragraph = (text: string) => ({type: "paragraph", content: [{type: "text", text}]});
        expect(cleaned.content).toEqual([
            paragraph("Оплата"),
            paragraph("Платежи"),
            paragraph("Приёмка"),
            paragraph("Регресс"),
            doc.content[4],
            {type: "tmsDefects", attrs: {status: "open"}},
        ]);
        expect(withoutRemovedEmbeds(cleaned)).toEqual(cleaned);
        expect(doc.content[1].type).toBe("tmsScenarios");
    });
});
