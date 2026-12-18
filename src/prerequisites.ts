import type { Course } from "./data";

// Only evaluate clauses where all codes resolve. Each inner array is a conjunction.
// An unparsed branch cannot safely be treated as a satisfied requirement.
export function alternatives(c:Course): string[][] | null {
  const match = c.description.match(/\bprerequisites?\s*:\s*([^.;]+)/i);
  if (!match || !c.prereqs.length) return null;
  let text = match[1].trim().replace(/^one of (the following: ?)?/i, "");
  const nums = text.match(/\b\d+[A-Za-z]*\b/g) || [];
  if (nums.length !== c.prereqs.length || /[()/]|\b(?:equivalent|consent|permission|standing|minimum|grade|experience|placement|except|concurrent|plus)\b/i.test(text)) return null;
  if (!nums.every((n,i)=>c.prereqs[i].split(" ")[1]===n)) return null;
  const ids = c.prereqs;
  if(ids.length===1)return [ids];
  const and=/\band\b/i.test(text), or=/\bor\b/i.test(text);
  if(and && or){
    // Explicitly separated alternatives, e.g. A and B, or C and D.
    const options=text.split(/,\s*or\s+/i);
    if(options.length<2 || options.some(x=>/\bor\b/i.test(x))) return null;
    let offset=0;
    const groups:string[][]=[];
    for(const part of options){
      const size=(part.match(/\b\d+[A-Za-z]*\b/g)||[]).length;
      if(!size || (size>1&&!/\band\b/i.test(part)))return null;
      groups.push(ids.slice(offset,offset+size));offset+=size;
    }
    return groups;
  }
  if(or)return ids.map(id=>[id]);
  return and?[ids]:null;
}

export function requirement(c:Course,has:(id:string)=>boolean){
  const paths=alternatives(c);
  if(!paths){
    const clause=c.description.match(/\bprerequisites?\s*:\s*([^.;]+)/i)?.[1]||"";
    // The bulletin also accepts MATH 122, absent from the current catalog.
    if(c.id==="MATH 212" && clause.trim()==="Mathematics 22, 112L, 122, or 122L"){
      return c.prereqs.some(has)?"":"MATH 22, MATH 112L, MATH 122 (check transfer credit), or MATH 122L";
    }
    return "review";
  }
  const missing=paths.map(group=>group.filter(id=>!has(id)));
  if(missing.some(group=>group.length===0))return "";
  return missing.map(group=>group.join(" and ")).join(" or ");
}
