import * as v from 'valibot';

export const musicUploadSchema = v.object({
  title: v.pipe(v.string(), v.minLength(1), v.maxLength(50)),
  artist: v.pipe(v.string(), v.minLength(1), v.maxLength(50))
});
