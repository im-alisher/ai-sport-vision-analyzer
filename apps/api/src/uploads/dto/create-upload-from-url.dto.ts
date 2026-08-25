import { IsUrl } from 'class-validator';

export class CreateUploadFromUrlDto {
  @IsUrl(
    { protocols: ['http', 'https'], require_tld: false },
    { message: 'Provide a valid http(s) video URL.' },
  )
  url!: string;
}
