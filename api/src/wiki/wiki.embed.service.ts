import {Injectable} from "@nestjs/common";
import type {AuthUser} from "../auth/auth.types.js";
import {DefectService} from "../defects/defect.service.js";
import type {DefectDetails, DefectSummary} from "../defects/defect.service.js";
import {WikiAccess} from "./wiki.access.js";

@Injectable()
export class WikiEmbedService {
    constructor(
        private readonly access: WikiAccess,
        private readonly defectService: DefectService,
    ) {}

    async defects(key: string, user: AuthUser): Promise<DefectSummary[]> {
        return this.defectService.listIn(await this.access.forView(key, user));
    }

    async defect(key: string, user: AuthUser, number: number): Promise<DefectDetails> {
        return this.defectService.findIn(await this.access.forView(key, user), number);
    }
}
