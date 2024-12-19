function isActive(pathname: string, currentPath: string){
    if(pathname == currentPath){
        return ["text-neutral-100", "bg-neutral-700 border-neutral-600"]
    }
    return ["text-neutral-400 border-neutral-800 "]
}


function sortByDate(date1: any, date2: any){
    const dateA: any = new Date(date1);
    const dateB: any = new Date(date2);
    return dateB - dateA;
}

function formatDate(date:any){
    const options = {year: 'numeric', month: 'long', day: 'numeric'}
    let fdate: string = new Date(date).toLocaleDateString('en-GB', options)
    
    return fdate
}


export {isActive, sortByDate, formatDate}