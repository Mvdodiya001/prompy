import type { Draft } from "@/lib/submission";

export type StepProps = {
  draft: Draft;
  update: (patch: Partial<Draft>) => void;
};

export type ContentStepProps = StepProps & {
  toast: (message: string) => void;
};

export type PreviewStepProps = Pick<StepProps, "draft"> & {
  setStep: (step: number) => void;
};
