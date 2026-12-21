import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class ParseOrderTextDto {
  @IsNotEmpty({ message: 'Teks pesanan tidak boleh kosong' })
  @IsString({ message: 'Teks pesanan harus berupa string' })
  @MinLength(5, { message: 'Teks pesanan minimal 5 karakter' })
  @MaxLength(500, { message: 'Teks pesanan maksimal 500 karakter' })
  text: string;

  @IsOptional()
  @IsString({ message: 'Alamat default harus berupa teks' })
  @MaxLength(200, { message: 'Alamat default maksimal 200 karakter' })
  defaultAddress?: string;
}

