type Game = {
    gameId: number,
    title: string,
    genreId: number,
    creatorId: number,
    creatorFirstName: string,
    creatorLastName: string,
    price:number,
    rating:number,
    platformIds: number[],
    creationDate: Date,
}