function isActive(pathname: string, currentPath: string){
    if(pathname == currentPath){
        return ["text-neutral-100", "bg-neutral-800 border-neutral-700"]
    }
    return ["text-neutral-500 border-neutral-900"]
}



export {isActive}