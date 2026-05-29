
/*
 * In TS the numbers are 64 bit long and thus the precision is around 15 digits
 * So we have the max number of digits we could ask for
*/

export const getRandomId = (size:number):number => {
    size = Math.min(15,size);
    return Math.floor(Math.random() * 10**(size));
}
