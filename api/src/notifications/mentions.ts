import type {ProjectEntity} from "../entities/project.entity.js";
import {ProjectRole} from "../entities/project.member.entity.js";

// Ник — латиница, цифры и _ (CreateUserDto): «@vkuznetsov», перед @ — начало строки или не буква
const MENTION = /(?<![\p{L}\p{N}_])@([A-Za-z0-9_]{5,32})(?![A-Za-z0-9_])/gu;

/**
 * Кого упомянули в тексте: участники проекта по нику (@ник), без учёта регистра.
 * «Участник» с одной вики упоминается только в комментариях вики
 */
export function mentionedIn(project: ProjectEntity, text: string, wiki: boolean): number[] {
    const names = new Set([...text.matchAll(MENTION)].map((match) => match[1].toLowerCase()));
    if (!names.size) return [];
    return project.members
        .filter((member) => member.user?.username && names.has(member.user.username.toLowerCase()))
        .filter((member) => wiki || member.role !== ProjectRole.Member)
        .map((member) => member.userId);
}
