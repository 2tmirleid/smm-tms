import {Transform} from "class-transformer";
import {ValidateIf} from "class-validator";

/** Поле можно не передавать, но null недопустим — в отличие от IsOptional, который пропускает и null */
export const IsOmittable = () => ValidateIf((_object, value) => value !== undefined);

const trimmed = (value: unknown) => (typeof value === 'string' ? value.trim() : value);

/** Обрезает пробелы по краям строки до проверок: строка из одних пробелов считается пустой */
export const Trim = () => Transform(({value}: {value: unknown}) => trimmed(value));

/** То же для каждого элемента массива строк */
export const TrimEach = () => Transform(({value}: {value: unknown}) => (Array.isArray(value) ? value.map(trimmed) : value));
