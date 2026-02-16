export interface SkillNode {
  id: number;
  text: string;
  tier: number;
  parent: SkillNode | null;
  children: SkillNode[];
  x: number;
  y: number;
  fx: number;
  fy: number;
  radius: number;
  color: string;
  unlocked: boolean;
}

export interface SkillEdge {
  from: SkillNode;
  to: SkillNode;
  label: string;
}