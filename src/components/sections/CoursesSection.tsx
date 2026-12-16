import type { CoursesConfig } from "@/types/config";
import dynamic from "next/dynamic";
import {
  SectionWrapper,
  Overline,
  SectionHeading,
} from "@/components/ui/SectionWrapper";

// Below the fold: the full course list plus its spotlight cards. Split so it
// doesn't weigh down the hero's hydration; `ssr` stays on so the rendered HTML
// for the section is unchanged.
const CourseShowMoreClient = dynamic(() =>
  import("./CourseShowMoreClient").then((m) => m.CourseShowMoreClient),
);

interface Props {
  data: CoursesConfig;
}

export function CoursesSection({ data }: Props) {
  return (
    <SectionWrapper id="courses" variant="dark">
      <Overline>{data.overline}</Overline>
      <SectionHeading>{data.heading}</SectionHeading>

      <CourseShowMoreClient data={data} />
    </SectionWrapper>
  );
}
