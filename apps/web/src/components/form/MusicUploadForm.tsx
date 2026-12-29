import React, { useEffect } from 'react';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import type * as v from 'valibot';
import { valibotResolver } from '@hookform/resolvers/valibot';
import { useForm } from 'react-hook-form';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { MusicUpload } from '@/types/music';
import { useMutation } from '@tanstack/react-query';
import { separateMusicMutationOptions } from '@/queries/musics/mutationOptions';
import { musicUploadSchema } from '@/schema';
import { LoaderCircleIcon } from 'lucide-react';

type Props = {
  selectedTrack?: MusicUpload;
  closeModal: () => void;
};

export default function MusicUploadForm({ selectedTrack, closeModal }: Props) {
  const separateMusicWithFile = useMutation(separateMusicMutationOptions());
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
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn('hidden pt-3', {
          block: selectedTrack
        })}
      >
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem className="mb-2">
              <FormLabel>Music</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="artist"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Artist</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <footer className="flex justify-end pt-4">
          <Button className="relative" disabled={separateMusicWithFile.isPending} type="submit">
            <p>Split Music</p>
            {separateMusicWithFile.isPending && <LoaderCircleIcon className="ml-1.5 h-4 w-4 animate-spin" />}
          </Button>
        </footer>
      </form>
    </Form>
  );
}
