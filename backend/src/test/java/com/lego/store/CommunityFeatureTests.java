package com.lego.store;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Admin dashboard, MOCs, marketplace, chat, comments, notifications, gift helper and sitemap. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CommunityFeatureTests {

    @Autowired
    MockMvc mvc;

    final JsonMapper json = JsonMapper.builder().build();

    private JsonNode read(ResultActions actions) throws Exception {
        return json.readTree(actions.andReturn().getResponse().getContentAsString());
    }

    private record Account(String token, String handle) {}

    private Account register(String first, String email) throws Exception {
        var auth = read(mvc.perform(post("/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"firstName\":\"%s\",\"lastName\":\"Tester\",\"email\":\"%s\",\"password\":\"supersecret\"}".formatted(first, email)))
                .andExpect(status().isCreated()));
        return new Account("Bearer " + auth.get("token").asString(), auth.get("user").get("handle").asString());
    }

    private String admin() throws Exception {
        var auth = read(mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"admin@brickhouse.dev\",\"password\":\"admin12345\"}")).andExpect(status().isOk()));
        return "Bearer " + auth.get("token").asString();
    }

    private long setId(String slug) throws Exception {
        return read(mvc.perform(get("/sets/" + slug))).get("set").get("id").asLong();
    }

    @Test
    void mocWithPartsListCommentsLikesAndPartsInCart() throws Exception {
        var author = register("Mira", "mira@moc.dev");
        var fan = register("Oto", "oto@moc.dev");

        mvc.perform(post("/mocs/parts/preview").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"parts\":\"Part,Color,Quantity\\n3001,Red,4\\n3001, red, 2\\n3023 White 10\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.parts", hasSize(2)))
                .andExpect(jsonPath("$.parts[0].quantity").value(6))
                .andExpect(jsonPath("$.parts[0].name").value("Brick 2 x 4"))
                .andExpect(jsonPath("$.pieces").value(16));
        mvc.perform(post("/mocs/parts/preview").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"parts\":\"3001,Red,4\\nnonsense\"}"))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.detail", containsString("2")));

        var moc = read(mvc.perform(multipart("/mocs").header("Authorization", author.token())
                        .param("title", "Tiny red house").param("description", "Small and cute")
                        .param("difficulty", "easy").param("steps", "[\"Build the walls, then the roof\",\"Done\"]")
                        .param("parts", "3001,Red,4\n3039,Red,6"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.moc.pieces").value(10))
                .andExpect(jsonPath("$.steps", hasSize(2)))
                .andExpect(jsonPath("$.steps[0]").value("Build the walls, then the roof")));
        long mocId = moc.get("moc").get("id").asLong();
        String slug = moc.get("moc").get("slug").asString();
        assertThat(slug).startsWith("tiny-red-house-");

        mvc.perform(get("/mocs").param("q", "red house")).andExpect(jsonPath("$.content[0].slug").value(slug));
        mvc.perform(post("/mocs/" + mocId + "/like").header("Authorization", fan.token())).andExpect(jsonPath("$.likeCount").value(1));
        mvc.perform(post("/comments/moc/" + mocId).header("Authorization", fan.token()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"text\":\"Love it\"}")).andExpect(status().isCreated());
        mvc.perform(get("/comments/moc/" + mocId)).andExpect(jsonPath("$[0].text").value("Love it"));

        // the author heard about the like and the comment
        mvc.perform(get("/notifications").header("Authorization", author.token()))
                .andExpect(jsonPath("$.unread").value(2))
                .andExpect(jsonPath("$.items[*].type", hasItems("MOC_LIKE", "COMMENT")));
        mvc.perform(post("/notifications/read").header("Authorization", author.token())).andExpect(jsonPath("$.unread").value(0));

        // missing parts go to the cart and into an order
        var details = read(mvc.perform(get("/mocs/" + slug)));
        long partId = details.get("parts").get(0).get("id").asLong();
        mvc.perform(post("/cart/quote").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"partId\":%d,\"quantity\":40}]}".formatted(partId)))
                .andExpect(jsonPath("$.items[0].partId").value(partId))
                .andExpect(jsonPath("$.subtotal").value(7.2));
        mvc.perform(post("/orders").header("Authorization", fan.token()).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"items":[{"partId":%d,"quantity":40}],"fullName":"Oto Tester","phone":"+421900000000",
                                 "country":"Slovakia","city":"Nitra","street":"Main 1","postalCode":"94901",
                                 "deliveryMethod":"courier","cardNumber":"4242 4242 4242 4242"}""".formatted(partId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.order.items[0].setNumber").value("3001"))
                .andExpect(jsonPath("$.order.items[0].quantity").value(40));
        // a set line still may not exceed 20
        mvc.perform(post("/cart/quote").contentType(MediaType.APPLICATION_JSON)
                .content("{\"items\":[{\"setId\":%d,\"quantity\":25}]}".formatted(setId("at-at-75313"))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void marketplaceDealFromRequestToSellerRating() throws Exception {
        var seller = register("Sela", "sela@market.dev");
        var buyer = register("Bruno", "bruno@market.dev");
        long setId = setId("at-at-75313");

        mvc.perform(multipart("/market/listings").header("Authorization", seller.token())
                        .param("setId", String.valueOf(setId)).param("condition", "COMPLETE").param("kind", "SALE"))
                .andExpect(status().isUnprocessableContent());
        var listing = read(mvc.perform(multipart("/market/listings").header("Authorization", seller.token())
                        .param("setId", String.valueOf(setId)).param("condition", "COMPLETE").param("kind", "SALE")
                        .param("price", "399").param("location", "Trnava"))
                .andExpect(status().isCreated()));
        long listingId = listing.get("id").asLong();

        mvc.perform(get("/market/listings").param("set", "at-at-75313")).andExpect(jsonPath("$.content[*].id", hasItem((int) listingId)));
        mvc.perform(get("/market/offers/" + setId)).andExpect(jsonPath("$.count").value(greaterThanOrEqualTo(1)));

        mvc.perform(post("/market/listings/" + listingId + "/deals").header("Authorization", seller.token())
                .contentType(MediaType.APPLICATION_JSON).content("{\"type\":\"BUY\"}")).andExpect(status().isUnprocessableContent());
        var deal = read(mvc.perform(post("/market/listings/" + listingId + "/deals").header("Authorization", buyer.token())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"type\":\"BUY\",\"message\":\"Can you ship to Žilina?\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("REQUESTED")));
        long dealId = deal.get("id").asLong();

        mvc.perform(post("/market/deals/" + dealId + "/review").header("Authorization", buyer.token())
                .contentType(MediaType.APPLICATION_JSON).content("{\"rating\":5}")).andExpect(status().isUnprocessableContent());
        mvc.perform(post("/market/deals/" + dealId + "/accept").header("Authorization", buyer.token())).andExpect(status().isNotFound());
        mvc.perform(post("/market/deals/" + dealId + "/accept").header("Authorization", seller.token()))
                .andExpect(jsonPath("$.status").value("ACCEPTED"));
        mvc.perform(get("/market/listings/" + listingId)).andExpect(jsonPath("$.status").value("RESERVED"));
        mvc.perform(post("/market/deals/" + dealId + "/complete").header("Authorization", buyer.token()))
                .andExpect(jsonPath("$.status").value("COMPLETED"));
        mvc.perform(post("/market/deals/" + dealId + "/review").header("Authorization", buyer.token())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"rating\":5,\"review\":\"Perfect\"}"))
                .andExpect(jsonPath("$.rating").value(5));

        mvc.perform(get("/market/sellers/" + seller.handle()))
                .andExpect(jsonPath("$.stats.rating").value(5.0))
                .andExpect(jsonPath("$.stats.sales").value(1))
                .andExpect(jsonPath("$.reviews[0].review").value("Perfect"));
        mvc.perform(get("/me/collection").header("Authorization", buyer.token())).andExpect(jsonPath("$", hasItem((int) setId)));
        mvc.perform(get("/market/me").header("Authorization", seller.token()))
                .andExpect(jsonPath("$.listings[0].status").value("SOLD"))
                .andExpect(jsonPath("$.deals[0].iAmSeller").value(true));
        mvc.perform(get("/notifications").header("Authorization", seller.token()))
                .andExpect(jsonPath("$.items[*].type", hasItems("DEAL_REQUEST", "DEAL_COMPLETED", "REVIEW")));
    }

    @Test
    void privateChatWithUnreadCounts() throws Exception {
        var a = register("Ada", "ada@chat.dev");
        var b = register("Ben", "ben@chat.dev");
        mvc.perform(post("/chat/with/" + a.handle()).header("Authorization", a.token())).andExpect(status().isUnprocessableContent());
        long id = read(mvc.perform(post("/chat/with/" + b.handle()).header("Authorization", a.token()))).get("id").asLong();
        mvc.perform(post("/chat/conversations/" + id + "/messages").header("Authorization", a.token())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"text\":\"Hi Ben! Is the AT-AT still for sale?\"}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.mine").value(true));

        mvc.perform(get("/chat/unread").header("Authorization", b.token())).andExpect(jsonPath("$.unread").value(1));
        mvc.perform(get("/chat/conversations").header("Authorization", b.token()))
                .andExpect(jsonPath("$[0].with.handle").value(a.handle()))
                .andExpect(jsonPath("$[0].unread").value(1));
        mvc.perform(get("/chat/conversations/" + id).header("Authorization", b.token()))
                .andExpect(jsonPath("$.messages[0].text").value("Hi Ben! Is the AT-AT still for sale?"))
                .andExpect(jsonPath("$.messages[0].mine").value(false));
        mvc.perform(get("/chat/unread").header("Authorization", b.token())).andExpect(jsonPath("$.unread").value(0));

        var outsider = register("Eve", "eve@chat.dev");
        mvc.perform(get("/chat/conversations/" + id).header("Authorization", outsider.token())).andExpect(status().isNotFound());
        mvc.perform(get("/notifications/stream")).andExpect(status().isUnauthorized());
    }

    @Test
    void adminDashboardOrdersAndUsers() throws Exception {
        var user = register("Ulla", "ulla@admin.dev");
        String admin = admin();
        mvc.perform(get("/admin/stats").header("Authorization", user.token())).andExpect(status().isForbidden());

        long id = setId("at-at-75313");
        var order = read(mvc.perform(post("/orders").header("Authorization", user.token()).contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"items":[{"setId":%d,"quantity":1}],"fullName":"Ulla Tester","phone":"+421900000000",
                         "country":"Slovakia","city":"Nitra","street":"Main 1","postalCode":"94901",
                         "deliveryMethod":"courier","cardNumber":"4242 4242 4242 4242"}""".formatted(id))));
        String number = order.get("order").get("number").asString();

        mvc.perform(get("/admin/stats").param("days", "30").param("tz", "Europe/Bratislava").header("Authorization", admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.series", hasSize(30)))
                .andExpect(jsonPath("$.revenue.value").value(greaterThan(0.0)))
                .andExpect(jsonPath("$.topSets[*].slug", hasItem("at-at-75313")));
        mvc.perform(get("/admin/orders").param("q", number).header("Authorization", admin))
                .andExpect(jsonPath("$.content[0].number").value(number))
                .andExpect(jsonPath("$.content[0].email").value("ulla@admin.dev"));
        mvc.perform(put("/admin/orders/" + number + "/status").header("Authorization", admin)
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"SHIPPED\"}"))
                .andExpect(jsonPath("$.status").value("SHIPPED"))
                .andExpect(jsonPath("$.trackingNumber").isNotEmpty());
        mvc.perform(put("/admin/orders/" + number + "/status").header("Authorization", admin)
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"PAID\"}"))
                .andExpect(status().isUnprocessableContent());

        var users = read(mvc.perform(get("/admin/users").param("q", "ulla@admin").header("Authorization", admin)));
        long userId = users.get("content").get(0).get("id").asLong();
        assertThat(users.get("content").get(0).get("orders").asLong()).isEqualTo(1);
        mvc.perform(patch("/admin/users/" + userId).header("Authorization", admin)
                .contentType(MediaType.APPLICATION_JSON).content("{\"blocked\":true}")).andExpect(jsonPath("$.blocked").value(true));
        mvc.perform(get("/auth/me").header("Authorization", user.token())).andExpect(status().isUnauthorized());
        mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"ulla@admin.dev\",\"password\":\"supersecret\"}")).andExpect(status().isUnprocessableContent());
        mvc.perform(get("/admin/sets/" + id).header("Authorization", admin)).andExpect(jsonPath("$.themeSlug").value("star-wars"));
    }

    @Test
    void giftHelperFallsBackToItsOwnMatchingWithoutAKey() throws Exception {
        mvc.perform(get("/ai/status")).andExpect(jsonPath("$.ai").value(false));
        var answer = read(mvc.perform(post("/ai/gift").header("Accept-Language", "ru").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"age\":10,\"budget\":120,\"interests\":\"космос и звёздные войны\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ai").value(false))
                .andExpect(jsonPath("$.picks", hasSize(greaterThan(0))))
                .andExpect(jsonPath("$.picks[0].set.theme.slug").value("star-wars")));
        for (var pick : answer.get("picks")) {
            assertThat(pick.get("set").get("price").asDouble()).isLessThanOrEqualTo(120);
            assertThat(pick.get("set").get("ageMin").asInt()).isLessThanOrEqualTo(10);
            assertThat(pick.get("reason").asString()).isNotBlank();
        }
        mvc.perform(post("/ai/gift").contentType(MediaType.APPLICATION_JSON).content("{\"age\":5,\"budget\":5}"))
                .andExpect(jsonPath("$.picks", hasSize(0)));
    }

    @Test
    void sitemapListsSetsInAllLanguages() throws Exception {
        mvc.perform(get("/seo/sitemap.xml"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("/sets/at-at-75313</loc>")))
                .andExpect(content().string(containsString("hreflang=\"ru\"")));
    }
}
