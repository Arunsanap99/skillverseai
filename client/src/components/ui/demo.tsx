import React, { useState } from "react";
import WorkspaceForm from "@/components/ui/form-layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  CardAction,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  Zap,
  Flame,
  ArrowRight,
  Check,
  Gamepad2,
  Layers,
  ShieldCheck,
  Star,
  Activity,
  Code2,
  ChevronRight,
} from "lucide-react";

export default function DemoOne() {
  const [activeTab, setActiveTab] = useState<"buttons" | "cards" | "form">("buttons");

  return (
    <div className="w-full max-w-6xl mx-auto p-4 sm:p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-white/[0.08] pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
            <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
              Component System
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            SkillVerse Buttons & Cards
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Production-ready Smooth UI & Retro Arcade component variants with dark mode support.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-white/[0.05] rounded-xl border border-slate-200/80 dark:border-white/[0.08]">
          <button
            onClick={() => setActiveTab("buttons")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer ${
              activeTab === "buttons"
                ? "bg-white dark:bg-[#0C101A] text-slate-900 dark:text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Buttons ({11})
          </button>
          <button
            onClick={() => setActiveTab("cards")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer ${
              activeTab === "cards"
                ? "bg-white dark:bg-[#0C101A] text-slate-900 dark:text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Cards ({7})
          </button>
          <button
            onClick={() => setActiveTab("form")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer ${
              activeTab === "form"
                ? "bg-white dark:bg-[#0C101A] text-slate-900 dark:text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Workspace Form
          </button>
        </div>
      </div>

      {/* BUTTONS SHOWCASE */}
      {activeTab === "buttons" && (
        <div className="space-y-8 animate-in fade-in duration-200">
          {/* Smooth SaaS Buttons */}
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-500" />
              Smooth UI SaaS Variants
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono">variant="primary"</span>
                  <Badge variant="outline">Brand Main</Badge>
                </div>
                <Button variant="primary" className="w-full" leftIcon={<Sparkles className="w-4 h-4" />}>
                  Primary Indigo Action
                </Button>
              </div>

              <div className="p-4 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono">variant="emerald"</span>
                  <Badge variant="outline">Success / Accent</Badge>
                </div>
                <Button variant="emerald" className="w-full" leftIcon={<Check className="w-4 h-4" />}>
                  Verified Credential
                </Button>
              </div>

              <div className="p-4 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono">variant="secondary"</span>
                  <Badge variant="outline">Neutral Elevated</Badge>
                </div>
                <Button variant="secondary" className="w-full">
                  Secondary Action
                </Button>
              </div>

              <div className="p-4 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono">variant="outline"</span>
                  <Badge variant="outline">Bordered</Badge>
                </div>
                <Button variant="outline" className="w-full">
                  Outline Filter
                </Button>
              </div>

              <div className="p-4 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono">variant="glow"</span>
                  <Badge variant="outline">Luminous</Badge>
                </div>
                <Button variant="glow" className="w-full" leftIcon={<Zap className="w-4 h-4" />}>
                  AI Optimization
                </Button>
              </div>

              <div className="p-4 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono">variant="destructive"</span>
                  <Badge variant="destructive">Alert</Badge>
                </div>
                <Button variant="destructive" className="w-full">
                  Delete Record
                </Button>
              </div>
            </div>
          </div>

          {/* Retro Arcade Buttons */}
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Gamepad2 className="w-4 h-4 text-amber-500" />
              Retro Arcade 8-Bit Variants (Gamification / Streaks)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono">variant="retro"</span>
                  <span className="font-bold text-[11px] text-amber-600">8-BIT GOLD</span>
                </div>
                <Button variant="retro" className="w-full" leftIcon={<Flame className="w-4 h-4 text-orange-600" />}>
                  CLAIM 50 XP 🔥
                </Button>
              </div>

              <div className="p-4 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono">variant="retro-indigo"</span>
                  <span className="font-bold text-[11px] text-indigo-500">8-BIT INDIGO</span>
                </div>
                <Button variant="retro" className="w-full bg-indigo-500 hover:bg-indigo-400 text-white shadow-[2px_2px_0px_0px_#0f172a] dark:shadow-[2px_2px_0px_0px_#ffffff]">
                  LEVEL UP ⚔️
                </Button>
              </div>

              <div className="p-4 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono">variant="retro-emerald"</span>
                  <span className="font-bold text-[11px] text-emerald-500">8-BIT EMERALD</span>
                </div>
                <Button variant="retro" className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-[2px_2px_0px_0px_#0f172a] dark:shadow-[2px_2px_0px_0px_#ffffff]">
                  SOLVE DSA +10 🚀
                </Button>
              </div>
            </div>
          </div>

          {/* Sizes & States */}
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-slate-400" />
              Proportional Sizes & States
            </h2>
            <div className="p-5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0C101A] flex flex-wrap items-center gap-3">
              <Button size="xs" variant="secondary">Size xs</Button>
              <Button size="sm" variant="secondary">Size sm</Button>
              <Button size="default" variant="primary">Size default (md)</Button>
              <Button size="lg" variant="primary">Size lg</Button>
              <Button size="xl" variant="glow" rightIcon={<ArrowRight className="w-4 h-4" />}>
                Size xl with Icon
              </Button>
              <Button variant="primary" isLoading>
                Saving
              </Button>
              <Button variant="secondary" disabled>
                Disabled
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* CARDS SHOWCASE */}
      {activeTab === "cards" && (
        <div className="space-y-8 animate-in fade-in duration-200">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* 1. Default SaaS Card */}
            <Card variant="default">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle size="md">Default Card</CardTitle>
                  <Badge variant="outline">Enterprise</Badge>
                </div>
                <CardDescription>
                  Clean, high-legibility container with subtle borders for daily views.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-xs text-slate-600 dark:text-slate-400 space-y-2">
                  <div className="flex justify-between py-1 border-b border-slate-100 dark:border-white/[0.05]">
                    <span>Target Role</span>
                    <span className="font-semibold text-slate-900 dark:text-white">Distributed Systems</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span>Readiness</span>
                    <span className="font-semibold text-emerald-500">92% Tier-1 Match</span>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <span className="text-[11px] text-slate-400">Updated 10m ago</span>
                <Button size="xs" variant="outline">View Report</Button>
              </CardFooter>
            </Card>

            {/* 2. Interactive Hover Card */}
            <Card variant="interactive">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle size="md">Interactive Lift Card</CardTitle>
                  <Sparkles className="w-4 h-4 text-indigo-500" />
                </div>
                <CardDescription>
                  Smooth hover lift (-translate-y-0.5) with soft ambient elevation shadow.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="p-3 rounded-lg bg-indigo-50/50 dark:bg-indigo-500/10 border border-indigo-200/50 dark:border-indigo-500/20 text-xs text-indigo-900 dark:text-indigo-300">
                  Hover anywhere over this card to observe the smooth micro-elevation.
                </div>
              </CardContent>
              <CardFooter>
                <span className="text-[11px] text-indigo-500 font-medium">Click to open</span>
                <ChevronRight className="w-4 h-4 text-indigo-500" />
              </CardFooter>
            </Card>

            {/* 3. Glassmorphism Card */}
            <Card variant="glass" sheen>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle size="md">Glassmorphic Card</CardTitle>
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                </div>
                <CardDescription>
                  Translucent backdrop blur with top light gradient sheen.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Ideal for floating command bars, interview HUD overlays, and sticky docks.
                </p>
              </CardContent>
              <CardFooter>
                <Button size="xs" variant="emerald" className="w-full">
                  Activate Feature
                </Button>
              </CardFooter>
            </Card>

            {/* 4. Ambient Glow Card */}
            <Card variant="glow">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle size="md">Luminous Glow Card</CardTitle>
                  <Zap className="w-4 h-4 text-indigo-400 animate-pulse" />
                </div>
                <CardDescription>
                  Indigo ambient glow ring designed to highlight primary recommendations.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-xs text-slate-700 dark:text-slate-300 space-y-1">
                  <p className="font-semibold text-indigo-600 dark:text-indigo-400">Pro Recommendation</p>
                  <p className="text-slate-500 dark:text-slate-400">
                    Solve 2 Dynamic Programming problems today to maintain your 14-day streak.
                  </p>
                </div>
              </CardContent>
              <CardFooter>
                <Button size="xs" variant="glow" className="w-full">
                  Start Practice
                </Button>
              </CardFooter>
            </Card>

            {/* 5. Retro Arcade 8-Bit Card */}
            <Card variant="retro">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-base tracking-wider text-slate-900 dark:text-white">
                    8-BIT RETRO CARD 🕹️
                  </h3>
                  <Flame className="w-5 h-5 text-amber-500" />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 font-mono">
                  Hard 4px offset shadow with pixel borders.
                </p>
              </CardHeader>
              <CardContent>
                <div className="p-3 bg-slate-100 dark:bg-black/40 border-2 border-slate-900 dark:border-white text-xs font-mono">
                  <p className="text-amber-500 font-bold">STREAK: 14 DAYS</p>
                  <p className="text-slate-700 dark:text-slate-300">XP: 2,450 / 3,000</p>
                </div>
              </CardContent>
              <CardFooter className="border-t-2 border-slate-900 dark:border-white">
                <Button size="xs" variant="retro" className="w-full">
                  COLLECT LOOT 💎
                </Button>
              </CardFooter>
            </Card>

            {/* 6. Elevated Floating Card */}
            <Card variant="elevated">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle size="md">Elevated Card</CardTitle>
                  <Star className="w-4 h-4 text-amber-400" />
                </div>
                <CardDescription>
                  Prominent layered surface with soft ambient shadow.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Excellent for featured pricing tiers, placement drive highlights, and summaries.
                </p>
              </CardContent>
              <CardFooter>
                <Button size="xs" variant="secondary" className="w-full">
                  Learn More
                </Button>
              </CardFooter>
            </Card>
          </div>
        </div>
      )}

      {/* WORKSPACE FORM */}
      {activeTab === "form" && (
        <div className="animate-in fade-in duration-200">
          <WorkspaceForm />
        </div>
      )}
    </div>
  );
}
