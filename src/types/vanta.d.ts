declare module "vanta/dist/vanta.fog.min" {
  const effect: (options: Record<string, unknown>) => { destroy: () => void };
  export default effect;
}
