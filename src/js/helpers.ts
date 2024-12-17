function isActive(pathname: string, currentPath: string){
    if(pathname == currentPath){
        return ["text-neutral-100", "bg-neutral-700 border-neutral-600"]
    }
    return ["text-neutral-400 border-neutral-800 "]
}



export {isActive}