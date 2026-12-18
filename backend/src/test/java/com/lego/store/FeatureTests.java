package com.lego.store;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class FeatureTests {

    @Autowired
    MockMvc mvc;

    final JsonMapper json = JsonMapper.builder().build();

    private JsonNode read(org.springframework.test.web.servlet.ResultActions actions) throws Exception {
        return json.readTree(actions.andReturn().getResponse().getContentAsString());
    }

    private String register(String first, String email) throws Exception {
        var auth = read(mvc.perform(post("/auth/register").header("Accept-Language", "sk").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"firstName\":\"%s\",\"lastName\":\"Tester\",\"email\":\"%s\",\"password\":\"supersecret\"}".formatted(first, email)))
                .andExpect(status().isCreated()));
        assertThat(auth.get("user").get("handle").asString()).isNotBlank();
        return "Bearer " + auth.get("token").asString();
    }

    private long setId(String slug) throws Exception {
        return read(mvc.perform(get("/sets/" + slug))).get("set").get("id").asLong();
    }

    @Test
    void welcomeBonusPointsAtCheckoutAndCancelRefund() throws Exception {
        String token = register("Petra", "petra@test.dev");
        mvc.perform(get("/me/points").header("Authorization", token))
                .andExpect(jsonPath("$.balance").value(200))
                .andExpect(jsonPath("$.history[0].reason").value("WELCOME"));
        mvc.perform(get("/me/profile").header("Authorization", token))
                .andExpect(jsonPath("$.lang").value("sk"));

        long id = setId("at-at-75313");
        int stockBefore = read(mvc.perform(get("/sets/at-at-75313"))).get("set").get("stock").asInt();

        mvc.perform(post("/cart/quote").header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"setId\":%d,\"quantity\":1}],\"usePoints\":true,\"deliveryMethod\":\"express\"}".formatted(id)))
                .andExpect(jsonPath("$.pointsUsed").value(200))
                .andExpect(jsonPath("$.pointsDiscount").value(2.0))
                .andExpect(jsonPath("$.shipping").value(9.99));

        var order = read(mvc.perform(post("/orders").header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"items":[{"setId":%d,"quantity":1}],"fullName":"Petra T","phone":"+421","country":"SK",
                                 "city":"Bratislava","street":"Hlavná 1","postalCode":"81101","deliveryMethod":"courier",
                                 "cardNumber":"4242424242424242","usePoints":true,"saveAddress":true}
                                """.formatted(id)))
                .andExpect(status().isCreated())).get("order");
        assertThat(order.get("pointsUsed").asInt()).isEqualTo(200);
        int earned = order.get("pointsEarned").asInt();
        assertThat(earned).isGreaterThan(500);
        assertThat(order.get("timeline").get(0).get("status").asString()).isEqualTo("PAID");
        assertThat(order.get("items").get(0).get("setId").asLong()).isEqualTo(id);

        mvc.perform(get("/me/points").header("Authorization", token)).andExpect(jsonPath("$.balance").value(earned));
        mvc.perform(get("/me/addresses").header("Authorization", token))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].preferred").value(true));
        mvc.perform(get("/me/collection").header("Authorization", token)).andExpect(jsonPath("$", hasItem((int) id)));

        String number = order.get("number").asString();
        mvc.perform(post("/orders/" + number + "/cancel").header("Authorization", token))
                .andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.cancellable").value(false));
        mvc.perform(get("/me/points").header("Authorization", token)).andExpect(jsonPath("$.balance").value(200));
        mvc.perform(get("/sets/at-at-75313")).andExpect(jsonPath("$.set.stock").value(stockBefore));
        mvc.perform(post("/orders/" + number + "/cancel").header("Authorization", token))
                .andExpect(status().isUnprocessableContent());
    }

    @Test
    void wishlistWithAlertSettings() throws Exception {
        String token = register("Wendy", "wendy@test.dev");
        long a = setId("at-at-75313");
        long b = setId("titanic-10294");
        mvc.perform(put("/me/wishlist/" + a).header("Authorization", token)).andExpect(jsonPath("$.length()").value(1));
        mvc.perform(post("/me/wishlist/merge").header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"setIds\":[%d,%d]}".formatted(a, b)))
                .andExpect(jsonPath("$.length()").value(2));
        mvc.perform(put("/me/wishlist/" + a).header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"notifyPrice\":false}"))
                .andExpect(jsonPath("$[?(@.set.id==%d)].notifyPrice".formatted(a)).value(false));
        mvc.perform(delete("/me/wishlist/" + b).header("Authorization", token)).andExpect(status().isNoContent());
        mvc.perform(get("/me/wishlist").header("Authorization", token)).andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/me/wishlist")).andExpect(status().isUnauthorized());
    }

    @Test
    void profileAddressesAndPassword() throws Exception {
        String token = register("Olga", "olga@test.dev");
        String other = register("Oleg", "oleg@test.dev");
        String otherHandle = read(mvc.perform(get("/me/profile").header("Authorization", other))).get("handle").asString();

        mvc.perform(put("/me/profile").header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"firstName\":\"Olga\",\"handle\":\"olga-bricks\",\"bio\":\"Technic fan\",\"avatarColor\":\"#00852B\",\"lang\":\"ru\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.handle").value("olga-bricks"))
                .andExpect(jsonPath("$.lang").value("ru"));
        mvc.perform(put("/me/profile").header("Authorization", token).header("Accept-Language", "ru").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"firstName\":\"Olga\",\"handle\":\"%s\"}".formatted(otherHandle)))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.detail").value("Этот никнейм уже занят"));

        String address = """
                {"label":"Home","fullName":"Olga T","phone":"+420","country":"CZ","city":"Praha","street":"Národní 1","postalCode":"11000"}
                """;
        var list = read(mvc.perform(post("/me/addresses").header("Authorization", token).contentType(MediaType.APPLICATION_JSON).content(address))
                .andExpect(status().isCreated()));
        long first = list.get(0).get("id").asLong();
        mvc.perform(post("/me/addresses").header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                        .content(address.replace("Home", "Work").replace("\"11000\"", "\"11001\"").replace("}", ",\"preferred\":true}")))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].label").value("Work"));
        mvc.perform(delete("/me/addresses/" + first).header("Authorization", other)).andExpect(status().isNotFound());

        mvc.perform(put("/me/password").header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"nope\",\"newPassword\":\"newsecret1\"}"))
                .andExpect(status().isUnprocessableContent());
        mvc.perform(put("/me/password").header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"supersecret\",\"newPassword\":\"newsecret1\"}"))
                .andExpect(status().isNoContent());
        mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"olga@test.dev\",\"password\":\"newsecret1\"}"))
                .andExpect(status().isOk());
    }

    @Test
    void communityFollowPostLikeAndCollection() throws Exception {
        String alice = register("Alice", "alice@test.dev");
        String bob = register("Bob", "bob@test.dev");
        String aliceHandle = read(mvc.perform(get("/me/profile").header("Authorization", alice))).get("handle").asString();
        long setId = setId("titanic-10294");

        mvc.perform(put("/me/collection/" + setId).header("Authorization", alice)).andExpect(jsonPath("$", hasItem((int) setId)));

        byte[] png = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0};
        var post = read(mvc.perform(multipart("/posts")
                        .file(new MockMultipartFile("image", "build.png", "image/png", png))
                        .param("caption", "Finally finished!")
                        .param("setId", String.valueOf(setId))
                        .header("Authorization", alice))
                .andExpect(status().isCreated()));
        long postId = post.get("id").asLong();
        mvc.perform(get("/files/" + post.get("image").asString()))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.content().contentType("image/png"));
        mvc.perform(multipart("/posts")
                        .file(new MockMultipartFile("image", "evil.png", "image/png", "<script>".getBytes()))
                        .header("Authorization", alice))
                .andExpect(status().isUnprocessableContent());
        mvc.perform(get("/files/..%2F..%2Fetc%2Fpasswd")).andExpect(status().is4xxClientError());

        mvc.perform(post("/collectors/" + aliceHandle + "/follow").header("Authorization", bob))
                .andExpect(jsonPath("$.followers").value(1));
        mvc.perform(post("/posts/" + postId + "/like").header("Authorization", bob))
                .andExpect(jsonPath("$.likeCount").value(1));
        mvc.perform(post("/posts/" + postId + "/like").header("Authorization", bob))
                .andExpect(jsonPath("$.likeCount").value(1));

        mvc.perform(get("/community/feed").param("scope", "following").header("Authorization", bob))
                .andExpect(jsonPath("$.content[0].id").value(postId))
                .andExpect(jsonPath("$.content[0].likedByMe").value(true))
                .andExpect(jsonPath("$.content[0].author.handle").value(aliceHandle));
        mvc.perform(get("/collectors/" + aliceHandle).header("Authorization", bob))
                .andExpect(jsonPath("$.followers").value(1))
                .andExpect(jsonPath("$.sets").value(1))
                .andExpect(jsonPath("$.likes").value(1))
                .andExpect(jsonPath("$.followedByMe").value(true))
                .andExpect(jsonPath("$.collector.name").value("Alice T."));
        mvc.perform(get("/collectors/" + aliceHandle + "/collection")).andExpect(jsonPath("$.sets[0].id").value(setId));
        mvc.perform(get("/collectors/top")).andExpect(jsonPath("$[?(@.collector.handle=='%s')]".formatted(aliceHandle)).exists());

        mvc.perform(delete("/posts/" + postId).header("Authorization", bob)).andExpect(status().isNotFound());
        mvc.perform(delete("/posts/" + postId).header("Authorization", alice)).andExpect(status().isNoContent());
        mvc.perform(get("/community/feed").param("author", aliceHandle)).andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    void searchSuggestCompareAndShopConfig() throws Exception {
        mvc.perform(get("/search/suggest").param("q", "75313"))
                .andExpect(jsonPath("$.sets[0].slug").value("at-at-75313"));
        mvc.perform(get("/search/suggest").param("q", "star"))
                .andExpect(jsonPath("$.themes[0].slug").value("star-wars"))
                .andExpect(jsonPath("$.sets.length()").value(6));
        mvc.perform(get("/search/suggest").param("q", "x")).andExpect(jsonPath("$.sets.length()").value(0));

        long a = setId("at-at-75313");
        long b = setId("titanic-10294");
        mvc.perform(get("/sets/by-ids").param("ids", b + "," + a))
                .andExpect(jsonPath("$[0].id").value(b))
                .andExpect(jsonPath("$[1].id").value(a));

        mvc.perform(get("/shop/config"))
                .andExpect(jsonPath("$.stripeEnabled").value(false))
                .andExpect(jsonPath("$.loyalty.welcomeBonus").value(200));
    }
}
