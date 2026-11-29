import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import * as v from 'valibot';
import { valibotResolver } from '@hookform/resolvers/valibot';
import { Loader2Icon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useSeparateMusic } from '@/hooks/queries/music/useMusics';
import { cn } from '@/lib/utils';
import { musicUploadSchema } from '@/schema';
import { MusicUpload } from '@/types/music';

type Props = {
  selectedTrack?: MusicUpload;
  closeModal: () => void;
};

export default function MusicUploadForm({ selectedTrack, closeModal }: Props) {
  const separateMusicWithFile = useSeparateMusic();
  const form = useForm<v.InferInput<typeof musicUploadSchema>>({
    resolver: valibotResolver(musicUploadSchema),
    defaultValues: {
      title: '',
      artist: ''
    }
  });

  useEffect(() => {
    if (!selectedTrack) return;
    form.setValue('title', selectedTrack.title, {
      shouldDirty: true
    });
    form.setValue('artist', selectedTrack.artist);
  }, [selectedTrack, form]);

  const onSubmit = async (data: v.InferOutput<typeof musicUploadSchema>) => {
    if (!selectedTrack) return;

    const uploadedMusic = {
      ...selectedTrack,
      title: data.title,
      artist: data.artist
    };
    separateMusicWithFile.mutate(uploadedMusic, {
      onSettled: closeModal
    });
  };

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className={cn('hidden pt-3', {
        block: selectedTrack
      })}
    >
      <FieldGroup className="gap-3">
        <Controller
          control={form.control}
          name="title"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="music-upload-title">Music</FieldLabel>
              <Input {...field} id="music-upload-title" aria-invalid={fieldState.invalid} />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="artist"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="music-upload-artist">Artist</FieldLabel>
              <Input {...field} id="music-upload-artist" aria-invalid={fieldState.invalid} />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      </FieldGroup>
      <footer className="flex justify-end pt-4">
        <Button className="relative" disabled={separateMusicWithFile.isPending} type="submit">
          <p>Split Music</p>
          {separateMusicWithFile.isPending && <Loader2Icon className="ml-1.5 h-4 w-4 animate-spin" />}
        </Button>
      </footer>
    </form>
  );
}
