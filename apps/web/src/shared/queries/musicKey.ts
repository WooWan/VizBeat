export const musicKey = {
  all: ['music'] as const,
  detail: (id: string) => [...musicKey.all, 'detail', id] as const
};
