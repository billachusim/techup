import { GraduationCap, TrendingUp, BookOpen, Award } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { departments } from "@/data/departments";

const stats = [
  { icon: GraduationCap, value: "6,000+", label: "Students Trained" },
  { icon: TrendingUp, value: "75%", label: "Employed Within 6 Months" },
  { icon: BookOpen, value: String(departments.length), label: "Training Departments" },
  { icon: Award, value: "4+", label: "Years Training Excellence" },
];

const StatsBar = () => {
  return (
    <section className="border-b border-border bg-primary/5 px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">
        <div className="grid auto-rows-fr grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {stats.map((stat) => (
            <div key={stat.label} className="flex h-full flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-card p-4 text-center shadow-sm sm:p-5">
              <stat.icon className="w-7 h-7 text-primary" aria-hidden="true" />
              <span className="text-3xl md:text-4xl font-bold text-foreground">{stat.value}</span>
              <span className="text-sm text-muted-foreground">{stat.label}</span>
            </div>
          ))}
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          <Link to="/outcomes" className="underline hover:text-link">How we count these numbers</Link>
        </p>
        <p className="text-xs text-muted-foreground text-center mt-4 max-w-3xl mx-auto leading-relaxed">
          According to the{" "}
          <a
            href="https://www.weforum.org/publications/the-future-of-jobs-report-2025/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-link"
          >
            World Economic Forum Future of Jobs Report (2025)
          </a>
          , AI and big data are the fastest-growing skills employers are asking for, and AI and machine learning specialists are among the fastest-growing jobs.
        </p>
      </div>
    </section>
  );
};

export default StatsBar;
