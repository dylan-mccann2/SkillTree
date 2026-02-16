import type { SkillNode, SkillEdge } from "~/types/skillTree";

export const useSkillTreeLayout = () => {
  class ForceDirectedRadialLayout {
    private centerX: number;
    private centerY: number;

    constructor(centerX: number, centerY: number) {
      this.centerX = centerX;
      this.centerY = centerY;
    }

    simulate(nodes: SkillNode[], edges: SkillEdge[], iterations = 300) {
      const root = nodes.find(n => n.tier === 0);
      if (!root) return;

      // Pin root to center and shift all nodes to match actual center
      const offsetX = this.centerX - root.x;
      const offsetY = this.centerY - root.y;
      nodes.forEach(node => {
        node.x += offsetX;
        node.y += offsetY;
      });

      for (let i = 0; i < iterations; i++) {
        const progress = i / iterations;
        // Reset forces
        nodes.forEach(node => {
          node.fx = 0;
          node.fy = 0;
        });

        // Apply forces
        this.applyRadialForce(nodes);
        this.applyRepulsion(nodes);
        this.applyEdgeAttraction(edges);
        this.applyParentAttraction(nodes);
        this.applySiblingSpacing(nodes, progress);

        // Update positions
        this.updatePositions(nodes, progress);
      }
    }

    private applyRadialForce(nodes: SkillNode[]) {
      nodes.forEach(node => {
        if (node.tier === 0) return;

        const dx = node.x - this.centerX;
        const dy = node.y - this.centerY;
        const currentRadius = Math.sqrt(dx * dx + dy * dy);
        const targetRadius = node.tier * 140;

        const force = (targetRadius - currentRadius) * 0.1;
        const angle = Math.atan2(dy, dx);

        node.fx += Math.cos(angle) * force;
        node.fy += Math.sin(angle) * force;
      });
    }

    private applyRepulsion(nodes: SkillNode[]) {
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const nodeA = nodes[i];
          const nodeB = nodes[j];

          if (nodeA === undefined || nodeB === undefined) continue;
          if (nodeA.tier === 0 || nodeB.tier === 0) continue;

          const dx = nodeB.x - nodeA.x;
          const dy = nodeB.y - nodeA.y;
          const distance = Math.sqrt(dx * dx + dy * dy) || 1;

          // Larger separation for non-siblings on the same tier
          const areSiblings = nodeA.parent === nodeB.parent;
          const sameTier = nodeA.tier === nodeB.tier;
          const padding = (sameTier && !areSiblings) ? 60 : 30;
          const minDist = nodeA.radius + nodeB.radius + padding;

          if (distance < minDist) {
            const force = (minDist - distance) * 0.5;
            nodeA.fx -= (dx / distance) * force;
            nodeA.fy -= (dy / distance) * force;
            nodeB.fx += (dx / distance) * force;
            nodeB.fy += (dy / distance) * force;
          }
        }
      }
    }

    private applyEdgeAttraction(edges: SkillEdge[]) {
      edges.forEach(edge => {
        const dx = edge.to.x - edge.from.x;
        const dy = edge.to.y - edge.from.y;
        const distance = Math.sqrt(dx * dx + dy * dy) || 1;
        const force = distance * 0.01;

        edge.from.fx += (dx / distance) * force;
        edge.from.fy += (dy / distance) * force;
        edge.to.fx -= (dx / distance) * force;
        edge.to.fy -= (dy / distance) * force;
      });
    }

    /**
     * Pull each child toward its parent's angular position from center.
     * This keeps subtrees clustered together.
     */
    private applyParentAttraction(nodes: SkillNode[]) {
      nodes.forEach(node => {
        if (node.tier === 0 || !node.parent) return;
        // Skip tier-1 nodes (their parent is the root at center, angle is meaningless)
        if (node.parent.tier === 0) return;

        const parentAngle = Math.atan2(
          node.parent.y - this.centerY,
          node.parent.x - this.centerX
        );
        const nodeAngle = Math.atan2(
          node.y - this.centerY,
          node.x - this.centerX
        );

        // Signed angular difference
        let angleDiff = parentAngle - nodeAngle;
        if (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
        if (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;

        // Apply tangential force toward parent's angle
        const strength = angleDiff * 30;

        // Tangent direction (perpendicular to radial)
        const radialAngle = Math.atan2(
          node.y - this.centerY,
          node.x - this.centerX
        );
        node.fx += -Math.sin(radialAngle) * strength;
        node.fy += Math.cos(radialAngle) * strength;
      });
    }

    /**
     * Evenly space siblings (children of the same parent) in a local arc
     * centered on the parent's angle from center.
     */
    private applySiblingSpacing(nodes: SkillNode[], progress: number) {
      // Group nodes by parent
      const siblingGroups = new Map<SkillNode, SkillNode[]>();
      nodes.forEach(node => {
        if (!node.parent || node.tier === 0) return;
        if (!siblingGroups.has(node.parent)) siblingGroups.set(node.parent, []);
        siblingGroups.get(node.parent)!.push(node);
      });

      siblingGroups.forEach((siblings, parent) => {
        if (siblings.length < 2) return;

        // Parent's angle from center
        const parentAngle = Math.atan2(
          parent.y - this.centerY,
          parent.x - this.centerX
        );

        // Sort siblings by their current angle
        siblings.sort((a, b) => {
          const aAngle = Math.atan2(a.y - this.centerY, a.x - this.centerX);
          const bAngle = Math.atan2(b.y - this.centerY, b.x - this.centerX);
          // Normalize relative to parent angle
          let aDiff = aAngle - parentAngle;
          let bDiff = bAngle - parentAngle;
          if (aDiff > Math.PI) aDiff -= 2 * Math.PI;
          if (aDiff < -Math.PI) aDiff += 2 * Math.PI;
          if (bDiff > Math.PI) bDiff -= 2 * Math.PI;
          if (bDiff < -Math.PI) bDiff += 2 * Math.PI;
          return aDiff - bDiff;
        });

        // Target angular spacing between siblings
        const spreadAngle = 0.35; // radians between each sibling
        const totalSpread = spreadAngle * (siblings.length - 1);
        const startAngle = parentAngle - totalSpread / 2;

        // Apply force toward target positions
        const strength = 15 + progress * 20; // ramp up over iterations
        siblings.forEach((node, idx) => {
          const targetAngle = startAngle + spreadAngle * idx;
          const nodeAngle = Math.atan2(
            node.y - this.centerY,
            node.x - this.centerX
          );

          let angleDiff = targetAngle - nodeAngle;
          if (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
          if (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;

          // Tangential push
          const radialAngle = Math.atan2(
            node.y - this.centerY,
            node.x - this.centerX
          );
          const force = angleDiff * strength;
          node.fx += -Math.sin(radialAngle) * force;
          node.fy += Math.cos(radialAngle) * force;
        });
      });
    }

    private updatePositions(nodes: SkillNode[], progress: number) {
      const damping = 0.6 + 0.3 * (1 - progress); // starts at 0.9, decays to 0.6
      nodes.forEach(node => {
        if (node.tier === 0) return;
        node.x += node.fx * damping;
        node.y += node.fy * damping;
      });
    }
  }

  return {
    ForceDirectedRadialLayout
  };
};