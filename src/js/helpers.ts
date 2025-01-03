function isActive(pathname: string, currentPath: string){
    
    if(pathname.split('/')[1] == currentPath){
        return ["active dark:text-neutral-100 text-netrual-950", "dark:bg-neutral-700 bg-neutral-200 border-neutral-300 dark:border-neutral-600"]
    }
    return ["dark:text-neutral-400 text-neutral-600 dark:border-neutral-800  border-neutral-100 dark:hover:text-neutral-50 hover:text-neutral-900"]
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

function updateAfterSwap(){
    followCurrentLink()
    checkTheme()
    toggleTheme()

    
}

function followCurrentLink(){
    const navbar = document.querySelector('[mobile-navigation] div nav')!;
    const activeLink = document.querySelector('[mobile-navigation] button.active')!;
    
   
    const activeElementOffset = activeLink.getBoundingClientRect().left;
    const activeElementWidth = activeLink.offsetWidth;
    const menuWidth = navbar.offsetWidth;
    const currentScrollLeft = navbar.scrollLeft;

    const myScrollPos = activeElementOffset + (activeElementWidth/2) + currentScrollLeft - (menuWidth/2);

   
    navbar.scrollLeft = myScrollPos;


}

function checkTheme(){
    if (localStorage.getItem('color-theme') === 'dark' || (!('color-theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {			
        document.documentElement.classList.add('dark');
        return;
    }
    document.documentElement.classList.remove('dark');
    
}

function toggleTheme(){
    const lightModeEnableBtns = document.querySelectorAll('[light-mode-enable]');
    const lightIcons = document.querySelectorAll('[light-icon]');
    const darkIcons = document.querySelectorAll('[dark-icon]');

    // Change the icons inside the button based on previous settings
    if (localStorage.getItem('color-theme') === 'dark' || (!('color-theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        darkIcons.forEach(darkIcon => {
            darkIcon.classList.remove('hidden');
        });
        
    } else {
        
        lightIcons.forEach(lightIcon => {
            lightIcon.classList.remove('hidden');
        });
        
    }

      lightModeEnableBtns.forEach(lightModeEnableBtn => {
        lightModeEnableBtn.addEventListener('click', ()=>{
                darkIcons.forEach(darkIcon => {
                darkIcon.classList.toggle('hidden');
            });

            lightIcons.forEach(lightIcon => {
                lightIcon.classList.toggle('hidden');
            });

            if (localStorage.getItem('color-theme')){
                if(localStorage.getItem('color-theme')=== 'light'){
                    document.documentElement.classList.add('dark');
                    localStorage.setItem('color-theme', 'dark');
                }else{
                    document.documentElement.classList.remove('dark');
                    localStorage.setItem('color-theme', 'light');
                }

            }else{
                if(document.documentElement.classList.contains('dark')){
                    document.documentElement.classList.remove('dark');
                    localStorage.setItem('color-theme', 'light');
                }else{
                    document.documentElement.classList.add('dark');
                    localStorage.setItem('color-theme', 'dark');
                }
            }


        })
    });
}



export {isActive, sortByDate, formatDate, updateAfterSwap, followCurrentLink}