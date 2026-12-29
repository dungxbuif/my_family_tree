"use client";

import { Person, Relationship } from "@/types";
import { buildAdjacencyLists, getFilteredTreeData } from "@/utils/treeHelpers";
import * as d3 from "d3";
import { Crosshair, ZoomIn, ZoomOut } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMemberListView } from "@/context/MemberListContext";
import { AVATAR_VERSION } from "./DefaultAvatar";

export interface BubbleMapTreeProps {
  personsMap: Map<string, Person>;
  relationships: Relationship[];
  roots: Person[];
  canEdit?: boolean;
}

// Define D3 Node and Link types
interface GraphNode extends d3.SimulationNodeDatum {
  id: string;
  people: Person[]; // [main, ...spouses]
  radius: number;
  width: number;
  isRoot: boolean;
}

interface GraphLink extends d3.SimulationLinkDatum<GraphNode> {
  type: string;
}

const showAvatar = true;

export default function BubbleMapTree({
  personsMap,
  relationships,
  roots,
}: BubbleMapTreeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const { focusCreatedPerson, setMemberModalId } = useMemberListView();
  const showDetail = useRef(setMemberModalId);
  useEffect(() => {
    showDetail.current = setMemberModalId;
  }, [setMemberModalId]);

  const handleZoomIn = useCallback(() => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current).transition().duration(200).call(zoomBehaviorRef.current.scaleBy, 1.25);
  }, []);

  const handleZoomOut = useCallback(() => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current).transition().duration(200).call(zoomBehaviorRef.current.scaleBy, 0.8);
  }, []);

  const handleResetView = useCallback(() => {
    if (!svgRef.current || !containerRef.current || !zoomBehaviorRef.current) return;
    const width = containerRef.current.clientWidth || 360;
    const height = containerRef.current.clientHeight || 420;
    const initialScale = width < 640 ? 0.72 : 1;
    const transform = d3.zoomIdentity
      .translate(width / 2, height / 2)
      .scale(initialScale)
      .translate(-width / 2, -height / 2);
    d3.select(svgRef.current).transition().duration(250).call(zoomBehaviorRef.current.transform, transform);
  }, []);

  const adj = useMemo(
    () => buildAdjacencyLists(relationships, personsMap),
    [relationships, personsMap],
  );

  // Build graph data (Group spouses into a single 'Family Unit' node)
  const { nodes, links } = useMemo(() => {
    const nodeMap = new Map<string, GraphNode>();
    const linkArray: GraphLink[] = [];

    const addFamilyUnit = (
      mainPerson: Person,
      spouses: Person[],
      isRoot: boolean,
    ) => {
      if (!nodeMap.has(mainPerson.id)) {
        const people = [mainPerson, ...spouses];
        const radius = isRoot ? 40 : 30;
        // Width expands for each additional spouse
        const width = radius * 2 + (people.length - 1) * (radius * 1.5);

        nodeMap.set(mainPerson.id, {
          id: mainPerson.id,
          people,
          radius,
          width,
          isRoot,
        });
      }
    };

    const walk = (personId: string, visited: Set<string>) => {
      if (visited.has(personId)) return;
      visited.add(personId);

      const data = getFilteredTreeData(personId, personsMap, adj, {
        hideDaughtersInLaw: false,
        hideSonsInLaw: false,
        hideDaughters: false,
        hideSons: false,
        hideMales: false,
        hideFemales: false,
      });

      if (!data.person) return;

      const spouses = data.spouses.map((s) => s.person);
      addFamilyUnit(
        data.person,
        spouses,
        roots.some((r) => r.id === personId),
      );

      data.children.forEach((child) => {
        // Link the Parent FamilyUnit -> Child FamilyUnit
        linkArray.push({
          source: personId,
          target: child.id,
          type: "child",
        });
        walk(child.id, new Set(visited));
      });
    };

    roots.forEach((root) => walk(root.id, new Set()));

    return { nodes: Array.from(nodeMap.values()), links: linkArray };
  }, [roots, personsMap, adj]);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    try {
      const width = Math.max(containerRef.current.clientWidth, 320);
      const height = Math.max(containerRef.current.clientHeight, 380);

      // Pin root nodes to the center
      const rootNodes = nodes.filter((n) => n.isRoot);
      if (rootNodes.length === 1) {
        rootNodes[0].fx = width / 2;
        rootNodes[0].fy = height / 2;
      } else if (rootNodes.length > 1) {
        rootNodes.forEach((n, i) => {
          n.fx = width / 2 + (i - (rootNodes.length - 1) / 2) * 150;
          n.fy = height / 2;
        });
      }

      const svg = d3
        .select(svgRef.current)
        .attr("viewBox", [0, 0, width, height])
        .style("cursor", "grab");
      svg.selectAll("*").remove(); // Clear previous render

      const g = svg.append("g");

      // Defs for avatar clipping
      const defs = svg.append("defs");
      defs
        .append("clipPath")
        .attr("id", "avatar-clip")
        .append("circle")
        .attr("r", 26)
        .attr("cx", 0)
        .attr("cy", 0);
      defs
        .append("clipPath")
        .attr("id", "avatar-clip-root")
        .append("circle")
        .attr("r", 36)
        .attr("cx", 0)
        .attr("cy", 0);

      // Zoom setup
      const zoom = d3
        .zoom<SVGSVGElement, unknown>()
        .scaleExtent([0.2, 4])
        .on("zoom", (event) => {
          g.attr("transform", event.transform);
        });
      zoomBehaviorRef.current = zoom;
      svg.call(
        zoom as unknown as (
          selection: d3.Selection<SVGSVGElement, unknown, null, undefined>,
        ) => void,
      );

      // Initial center + gentle mobile fit transform
      const initialScale = width < 640 ? 0.72 : 1;
      const initialTransform = d3.zoomIdentity
        .translate(width / 2, height / 2)
        .scale(initialScale)
        .translate(-width / 2, -height / 2);
      svg.call(
        zoom.transform as unknown as (
          selection: d3.Selection<SVGSVGElement, unknown, null, undefined>,
          transform: d3.ZoomTransform,
        ) => void,
        initialTransform,
      );

      // Force simulation
      const simulation = d3
        .forceSimulation<GraphNode>(nodes)
        .force(
          "link",
          d3
            .forceLink<GraphNode, GraphLink>(links)
            .id((d) => d.id)
            .distance(150),
        )
        .force("charge", d3.forceManyBody().strength(-1200))
        // Use width / 2 as the collision radius to prevent overlapping of the wider family units
        .force(
          "collide",
          d3
            .forceCollide<GraphNode>()
            .radius((d) => d.width / 2 + 15)
            .iterations(2),
        );

      // Draw links
      const link = g
        .append("g")
        .attr("stroke-opacity", 0.6)
        .selectAll("line")
        .data(links)
        .join("line")
        .attr("stroke", "var(--gp-border-subtle)")
        .attr("stroke-width", 2);

      // Draw nodes (Family Units)
      const node = g
        .append("g")
        .selectAll("g")
        .data(nodes)
        .join("g")
        .call(
          d3
            .drag<SVGGElement, GraphNode>()
            .on("start", (event, d) => {
              if (!event.active) simulation.alphaTarget(0.3).restart();
              d.fx = d.x;
              d.fy = d.y;
              svg.style("cursor", "grabbing");
            })
            .on("drag", (event, d) => {
              d.fx = event.x;
              d.fy = event.y;
            })
            .on("end", (event, d) => {
              if (!event.active) simulation.alphaTarget(0);
              if (!d.isRoot) {
                d.fx = null;
                d.fy = null;
              }
              svg.style("cursor", "grab");
            }) as never,
        );

      // Pill shape for the Family Unit
      node
        .append("rect")
        .attr("x", (d) => -d.width / 2)
        .attr("y", (d) => -d.radius)
        .attr("rx", (d) => d.radius)
        .attr("ry", (d) => d.radius)
        .attr("width", (d) => d.width)
        .attr("height", (d) => d.radius * 2)
        .attr("fill", "var(--gp-surface-card)")
        .attr("stroke", "var(--gp-brand-primary)")
        .attr("stroke-width", (d) => (d.isRoot ? 4 : 2))
        .attr("class", "shadow-md transition-all hover:scale-105 cursor-pointer");

      // Avatars for everyone in the Family Unit
      if (showAvatar) {
        node.each(function (d) {
          const unitContent = d3.select(this);

          d.people.forEach((person, index) => {
            // Calculate X offset for each avatar inside the pill
            // If 1 person (width = radius*2): offset = 0
            // If 2 people: spacing = radius*1.5. Offsets = -0.75*r, +0.75*r
            const totalSpacing = d.width - d.radius * 2;
            const spacingStep =
              d.people.length > 1 ? totalSpacing / (d.people.length - 1) : 0;
            const startX = -(totalSpacing / 2);
            const cx = startX + index * spacingStep;

            const avatarGroup = unitContent
              .append("g")
              .attr("transform", `translate(${cx}, 0)`)
              .attr("data-person-id", person.id)
              .attr("tabindex", 0)
              .attr("role", "button")
              .attr("aria-label", "Xem thông tin " + person.full_name)
              .on("click", () => showDetail.current(person.id))
              .on("keydown", (event: KeyboardEvent) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  showDetail.current(person.id);
                }
              });

            avatarGroup
              .append("image")
              .attr("x", -d.radius + 4)
              .attr("y", -d.radius + 4)
              .attr("width", (d.radius - 4) * 2)
              .attr("height", (d.radius - 4) * 2)
              .attr(
                "clip-path",
                d.isRoot ? "url(#avatar-clip-root)" : "url(#avatar-clip)",
              )
              .attr("preserveAspectRatio", "xMidYMid slice")
              .attr(
                "href",
                person.avatar_url ||
                (person.gender === "male"
                  ? `/avatar/${AVATAR_VERSION}/male.svg`
                  : `/avatar/${AVATAR_VERSION}/female.svg`),
              );
          });
        });
      }

      // Node text (concatenated names)
      node
        .append("text")
        .attr("dy", (d) => d.radius + 18)
        .attr("text-anchor", "middle")
        .attr("fill", "var(--gp-text-primary)")
        .attr("font-size", (d) => (d.isRoot ? "14px" : "12px"))
        .attr("font-weight", (d) => (d.isRoot ? "bold" : "normal"))
        .style("pointer-events", "none")
        .text((d) =>
          d.people.map((p) => p.full_name.split(" ").pop()).join(" & "),
        );

      simulation.on("tick", () => {
        link
          .attr("x1", (d) => (d.source as GraphNode).x!)
          .attr("y1", (d) => (d.source as GraphNode).y!)
          .attr("x2", (d) => (d.target as GraphNode).x!)
          .attr("y2", (d) => (d.target as GraphNode).y!);

        node.attr("transform", (d) => `translate(${d.x},${d.y})`);
      });

      const frame = requestAnimationFrame(() => {
        const id = rootNodes[0]?.id;
        if (id) {
          const node = svgRef.current?.querySelector<SVGGElement>(`g[data-person-id="${id}"]`);
          focusCreatedPerson(id, node ?? null);
        }
      });
      return () => {
        cancelAnimationFrame(frame);
        simulation.stop();
      };
    } catch (err) {
      console.error("D3 rendering error:", err);
      // D3 is an external renderer; surface a render failure to React.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setError(err instanceof Error ? err : new Error("Unknown error"));
    }
  }, [nodes, links, focusCreatedPerson]);

  if (error) {
    return (
      <div className="absolute inset-0 overflow-hidden bg-stone-50 rounded-2xl border border-stone-200/60 shadow-inner flex items-center justify-center p-4 text-center">
        <span className="text-stone-500">
          Tính năng này không được hỗ trợ trên trình duyệt của bạn ({error.message}). Vui lòng cập nhật hoặc sử dụng trình duyệt khác.
        </span>
      </div>
    );
  }

  return (
    <div className="relative h-[calc(100dvh-var(--mobile-nav-height)-var(--safe-bottom)-6.75rem)] min-h-[380px] w-full overflow-hidden bg-stone-50 md:h-[calc(100dvh-13rem)] md:rounded-2xl md:border md:border-stone-200/60 md:shadow-inner">
      <div ref={containerRef} className="w-full h-full">
        <svg ref={svgRef} className="w-full h-full block touch-none" />
      </div>

      {/* Floating Zoom & Recenter Controls */}
      <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5">
        <div className="flex min-h-11 items-center overflow-hidden rounded-full border border-border bg-surface shadow-soft">
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Thu nhỏ bong bóng"
            className="flex min-h-11 min-w-11 items-center justify-center text-stone-700 hover:bg-stone-100"
          >
            <ZoomOut className="size-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Phóng to bong bóng"
            className="flex min-h-11 min-w-11 items-center justify-center border-l border-border text-stone-700 hover:bg-stone-100"
          >
            <ZoomIn className="size-4" />
          </button>
        </div>
        <button
          type="button"
          onClick={handleResetView}
          aria-label="Căn giữa bong bóng"
          className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-border bg-surface text-primary shadow-soft hover:bg-primary-soft"
        >
          <Crosshair className="size-4" />
        </button>
      </div>
    </div>
  );
}
