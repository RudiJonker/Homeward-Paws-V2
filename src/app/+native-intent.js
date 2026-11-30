export function redirectSystemPath({path,initial}){
  // The open authentication session handles this callback.
  if(/^homewardpaws:\/\/auth\/google(?:[?#]|$)/.test(path)){
    return initial?'/login':null;
  }
  return path;
}
