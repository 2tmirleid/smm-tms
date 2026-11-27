import {PartialType, PickType} from "@nestjs/swagger";
import {CreateProjectDto} from "./create.project.dto.js";

// Ключ не меняется, лид меняется отдельно (PUT /projects/:key/lead)
export class UpdateProjectDto extends PartialType(
    PickType(CreateProjectDto, ['name', 'description', 'color'] as const),
) {}
